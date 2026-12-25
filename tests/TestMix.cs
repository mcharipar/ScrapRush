using System;
using System.IO;
using System.Reflection;
using System.Collections.Generic;
class TestMix{
 static Type type;
 static FieldInfo Field(string n){return type.GetField(n,BindingFlags.NonPublic|BindingFlags.Static);}
 static void Main(){
  int prev=-1;
  for(int k=0;k<100;k++){
   var deck=new Playlist(11,prev,new Random(k));
   for(int j=0;j<5;j++){
    var seen=new HashSet<int>();
    for(int i=0;i<11;i++){
     int song=deck.Next();
     if(!seen.Add(song)||song==prev)throw new Exception("shuffle");
     prev=song;
    }
   }
  }
  var asm=Assembly.LoadFrom("dist/ScrapRush.exe");type=asm.GetType("Extras");
  type.GetField("file").SetValue(null,Path.GetFullPath("dist/test-scores.txt"));
  var flags=BindingFlags.Static|BindingFlags.NonPublic;
  var start=type.GetMethod("StartPlaylist",flags);
  start.Invoke(null,null);
  int first=(int)Field("current").GetValue(null);
  start.Invoke(null,null);
  if(first==(int)Field("current").GetValue(null))throw new Exception("opening");
  var audio=(short[][])Field("audio").GetValue(null);
  for(int i=1;i<=19;i++)using(var f=new BinaryReader(asm.GetManifestResourceStream("s"+i))){
   f.BaseStream.Position=44;var raw=f.ReadBytes((int)f.BaseStream.Length-44);
   audio[i]=new short[raw.Length/2];Buffer.BlockCopy(raw,0,audio[i],0,raw.Length);
  }
  foreach(string field in new[]{"volume","beat","lead","climax"})Field(field).SetValue(null,.55);
  var frame=(Action<short[],int>)Delegate.CreateDelegate(typeof(Action<short[],int>),type.GetMethod("MusicFrame",flags));
  short[] output=new short[2];
  for(int k=0;k<12;k++){
   int old=(int)Field("current").GetValue(null);
   Field("pos").SetValue(null,audio[old==0?1:9+old].Length-132300);
   for(int i=0;i<30;i++){
    double energy=0;
    for(int j=0;j<2205;j++){frame(output,0);energy+=Math.Abs((int)output[0]);}
    if(energy<10000)throw new Exception("gap");
   }
   if(old==(int)Field("current").GetValue(null)||(int)Field("pos").GetValue(null)!=132300)throw new Exception("transition");
  }
  Console.WriteLine("PASS 500 shuffle cycles, opening rotation and 12 crossfades");
 }
}
