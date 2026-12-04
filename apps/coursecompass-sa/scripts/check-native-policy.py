"""Compile and run offline native policy checks using an installed JDK."""
from pathlib import Path
import os,shutil,subprocess,tempfile
root=Path(__file__).resolve().parents[1]
jdk=Path(os.environ['JAVA_HOME'])/'bin' if os.environ.get('JAVA_HOME') else None
javac=str(jdk/'javac') if jdk else shutil.which('javac')
java=str(jdk/'java') if jdk else shutil.which('java')
if not javac or not java:raise SystemExit('Install a JDK or set JAVA_HOME before running native checks.')
with tempfile.TemporaryDirectory(prefix='coursecompass-policy-') as classes:
 subprocess.run([javac,'-d',classes,str(root/'native/android/app/src/main/java/za/co/docheng/coursecompass/PracticePolicy.java'),str(root/'native/android/policy-test/PracticePolicyTest.java')],check=True)
 subprocess.run([java,'-cp',classes,'PracticePolicyTest'],check=True)
