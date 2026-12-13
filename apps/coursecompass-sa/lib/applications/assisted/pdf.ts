import {PDFDocument,PDFTextField,PDFDropdown,PDFName,PDFDict,EncryptedPDFError} from "pdf-lib";

export async function checkTemplate(bytes:Uint8Array){
  if(bytes.length>5*1024*1024)throw Error("Choose a PDF up to 5 MB.");
  const doc=await PDFDocument.load(bytes).catch(error=>{
    if(error instanceof EncryptedPDFError||(error instanceof Error&&/PDFDocument\.load.*is encrypted/i.test(error.message)))throw Error("This PDF is password-protected. Request an editable copy or use the provider’s recommended reader.");
    throw Error("Could not read this PDF. Download a fresh blank form from the provider.");
  });
  // pdf-lib may remove XFA while opening a form. Check it before that happens.
  const dict=doc.catalog.lookupMaybe(PDFName.of("AcroForm"),PDFDict);
  if(dict?.has(PDFName.of("XFA")))throw Error("XFA forms need the provider’s recommended reader.");
  const form=doc.getForm(),all=form.getFields();
  if(!all.length)throw Error("This may be a scan or a flat PDF. Ask for a fillable form or complete it manually.");
  const fields=all.flatMap(f=>{
    const name=f.getName();
    if(f.isReadOnly()||!name.trim()||/password|signature|declaration|consent|credit|bank|surety|^(__proto__|constructor|prototype)$/i.test(name))return [];
    if(f instanceof PDFTextField&&!f.isPassword()&&!f.getText())return [{name,options:null as string[]|null}];
    if(f instanceof PDFDropdown&&!f.getSelected().length)return [{name,options:f.getOptions()}];
    return [];
  });
  if(!fields.length)throw Error("No supported blank fields. Use an editable blank form or complete it manually.");
  return {doc,fields,skipped:all.length-fields.length};
}
export async function inspectPdf(bytes:Uint8Array){return (await checkTemplate(bytes)).fields;}
export async function fillPdf(bytes:Uint8Array,approved:Record<string,string>){
  const {fields,doc}=await checkTemplate(bytes),form=doc.getForm();
  if(!Object.keys(approved).length)throw Error("Choose at least one field.");
  for(const [name,value] of Object.entries(approved)){
    const allowed=fields.find(f=>f.name===name);
    if(!allowed||!value)throw Error("An unapproved or unsupported field was selected.");
    const f=form.getField(name);
    if(f instanceof PDFTextField)f.setText(value);
    else if(f instanceof PDFDropdown){
      if(!allowed.options?.includes(value))throw Error("Choose an exact available PDF option.");
      f.select(value);
    }
  }
  return doc.save();
}
