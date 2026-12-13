// Keep recent searches, course bookmarks, marks and preferences out of simulations.
export function learnerStorage(session=false) {
  if (document.querySelector(".pa-banner")) return {
    getItem: (key:string)=>key==="cc-cookie-choice"?"essential":null,
    setItem: ()=>{}, removeItem: ()=>{},
  };
  return session ? window.sessionStorage : window.localStorage;
}
