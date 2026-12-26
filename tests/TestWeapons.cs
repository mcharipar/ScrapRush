using System;
using System.Reflection;
using System.IO;
class TestWeapons {
 static Type direct;
 const BindingFlags flags=BindingFlags.Static|BindingFlags.NonPublic;
 static byte[] Report(bool bt,int mode,int phase){
  return (byte[])direct.GetMethod("Report",flags).Invoke(null,new object[]{bt,mode,phase});
 }
 static void Check(bool ok,string what){if(!ok)throw new Exception(what);}
 static void Main(){
  var game=Assembly.LoadFrom("dist/ScrapRush.exe");
  direct=game.GetType("Direct");
  foreach(bool bt in new[]{false,true}){
   int k=bt?3:1;
   var r=Report(bt,7,0);var t=Report(bt,8,0);
   Check(r[k+10]==0x25&&r[k+13]==7&&t[k+13]==1&&r[k+11]!=t[k+11],"walls");
   r=Report(bt,7,12);t=Report(bt,8,15);
   Check(r[k+10]==0x26&&r[k+19]==12&&t[k+19]==36,"trigger recoil");
   Check(r[k+3]==255&&t[k+2]==255&&t[k+3]<50,"motors");
   Check(Report(bt,0,0)[k+10]==5,"release");
  }
  foreach(var data in new[]{new[]{5,12,0,13,14},new[]{6,15,0,11,0}}){
   direct.GetField("force",flags).SetValue(null,data[0]);
   direct.GetField("started",flags).SetValue(null,0);
   direct.GetField("until",flags).SetValue(null,data[0]==5?302:80);
   var times=data[0]==5?new[]{1,130,185,260}:new[]{1,40,55,90};
   for(int j=0;j<4;j++)Check((int)direct.GetMethod("Phase",flags).Invoke(null,new object[]{times[j]})==data[j+1],"timing");
  }
  for(int n=20;n<22;n++)using(var f=new BinaryReader(game.GetManifestResourceStream("s"+n))){
   f.BaseStream.Position=22;Check(f.ReadInt16()==2&&f.ReadInt32()==22050,"stereo sample rate");
   f.BaseStream.Position=34;Check(f.ReadInt16()==16,"PCM16");
   f.BaseStream.Position=44;int peak=0;
   while(f.BaseStream.Position<f.BaseStream.Length)peak=Math.Max(peak,Math.Abs((int)f.ReadInt16()));
   Check(peak>15000,"audible impact");
  }
  Console.WriteLine("PASS USB and Bluetooth reports, motor phases and both embedded PCM shots");
 }
}
