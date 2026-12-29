"""Run after build.ps1. Requires Python with Pillow, Android SDK 35 and JDK 17."""
import os, secrets, subprocess, zipfile, base64
from pathlib import Path
from PIL import Image

src = Path(__file__).resolve().parent
root = src.parent
out = root/'dist'
work = out/'droid'
sdk = Path(os.getenv('ANDROID_HOME', work))
tools = sdk/'build-tools/35.0.0' if sdk != work else work/'android-15'
jar = sdk/'platforms/android-35/android.jar' if sdk != work else work/'android-35/android.jar'
jdk = Path(os.environ['JAVA_HOME']) if 'JAVA_HOME' in os.environ else next(work.glob('jdk-17*'))
java = jdk/'bin/java.exe'
res = work/'res/drawable'
classes = work/'classes'
for d in [res, classes]:
    d.mkdir(parents=True, exist_ok=True)

def run(*cmd):
    subprocess.run(cmd, check=True, cwd=work)

page = (out/'game.html').read_text('utf8')
mobile = (src/'tablet.js').read_text('utf-8-sig')
tracks = ','.join("'"+base64.b64encode((root/'audio'/(n+'.wav')).read_bytes()).decode()+"'" for n in ['press','sprint','orbit'])
for old,new in [
    ('<title>', '<meta name="viewport" content="width=1100,user-scalable=no"><title>'),
    ('];const clips=[]', ','+tracks+'];const clips=[]'),
    ('let live=performance.now()', 'if(window.mobileController)pads=[window.mobileController];let live=performance.now()'),
    ("lastDriver=q.rumble||webMotor?", "lastDriver=window.mobileController?'ANDROID':q.rumble||webMotor?"),
    ('detail=true','detail=false'), ('antialias:true','antialias:false'),
    ('if(mouse)cv.requestPointerLock()?.catch(()=>{})',''),
    ('Press a controller button to connect','Drag left to move • Drag right to aim • Hold FIRE and drag to shoot'),
    ('prev=now;controller(dt)','prev=now;if(!editingTouch)controller(dt);touchFrame(dt)'),
    ('\nrequestAnimationFrame(loop)\n','\n'+mobile+'\nrequestAnimationFrame(loop)\n')
]:
    assert old in page, old
    page = page.replace(old,new)
(work/'game.html').write_text(page,'utf8')
Image.open(root/'src/scrap.ico').save(res/'icon.png')
run(tools/'aapt.exe','package','-f','-M',src/'AndroidManifest.xml','-I',jar,'-S',res.parent,'-F','base.apk')
run(jdk/'bin/javac.exe','-encoding','UTF-8','--release','8','-classpath',jar,'-d',classes,src/'Game.java')
run(java,'-cp',tools/'lib/d8.jar','com.android.tools.r8.D8','--lib',jar,'--min-api','26','--output',work,*classes.rglob('*.class'))
with zipfile.ZipFile(work/'base.apk','a',zipfile.ZIP_DEFLATED) as z:
    z.write(work/'classes.dex','classes.dex')
    z.write(work/'game.html','assets/game.html')
run(tools/'zipalign.exe','-f','4','base.apk','aligned.apk')
private = Path.home()/'AppData/Local'/'ScrapRushBuild'
private.mkdir(exist_ok=True)
key, pw = private/'tablet.p12', private/'password'
if not key.exists():
    pw.write_text(secrets.token_hex(24))
    run(jdk/'bin/keytool.exe','-genkeypair','-keystore',key,'-storepass:file',pw,'-alias','tablet','-keyalg','RSA','-keysize','2048','-validity','10000','-dname','CN=ScrapRush')
sign = [java,'-jar',tools/'lib/apksigner.jar']
apk = out/'ScrapRush.apk'
run(*sign,'sign','--ks',key,'--ks-pass','file:'+str(pw),'--out',apk,'aligned.apk')
run(*sign,'verify','--verbose',apk)

