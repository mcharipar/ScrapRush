using System.Runtime.InteropServices;
using System.Threading;
using System;
using System.IO;
using System.Media;
using System.Reflection;
using System.Linq;
using System.Collections.Generic;
class Extras{
public static string file=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SiegeScrapRush","scores2.txt");
public static string Scores(string input){
lock(typeof(Extras)){
Directory.CreateDirectory(Path.GetDirectoryName(file));
var rows=File.Exists(file)?File.ReadAllLines(file).Where(x=>System.Text.RegularExpressions.Regex.IsMatch(x,@"^\[\d{1,9},\d+,\d+,\d+(,""[A-Z0-9_-]{1,8}"")?\]$")).ToList():new List<string>();
if(input!=""){
int split=input.LastIndexOf(',');
rows.Add("["+input.Substring(0,split)+","+DateTime.Now.ToString("yyyyMMdd")+",\""+input.Substring(split+1)+"\"]");}
rows=rows.OrderByDescending(x=>int.Parse(x.Split(',')[0].Substring(1))).Take(10).ToList();
if(input!="")File.WriteAllLines(file,rows.ToArray());
return "["+string.Join(",",rows)+"]";}}

[StructLayout(LayoutKind.Sequential,Pack=2)] struct Format{public ushort tag,ch;public uint rate,bytes;public ushort align,bits,extra;}
[StructLayout(LayoutKind.Sequential)] struct Header{public IntPtr data;public int size,recorded;public IntPtr user;public int flags,loops;public IntPtr next,reserved;}
[DllImport("winmm.dll")]static extern int waveOutOpen(out IntPtr h,int id,ref Format fmt,IntPtr callback,IntPtr instance,int flags);
[DllImport("winmm.dll")]static extern int waveOutPrepareHeader(IntPtr h,IntPtr p,int n);
[DllImport("winmm.dll")]static extern int waveOutWrite(IntPtr h,IntPtr p,int n);
[DllImport("winmm.dll")]static extern int waveOutUnprepareHeader(IntPtr h,IntPtr p,int n);
[DllImport("winmm.dll")]static extern int waveOutReset(IntPtr h);
[DllImport("winmm.dll")]static extern int waveOutClose(IntPtr h);
class Voice {public int id,pos;}
static List<Voice> voices=new List<Voice>();
static bool started;
public static volatile int heat;static int mode,last,pos;static double volume,beat,lead,climax;
public static volatile int track;
static short[][] audio=new short[12][];
static int current;
static double fade=1;
static double[] low=new double[2];
public static void Tick(int i,int f){
lock(voices){
 if(i==0&&mode==0)return;
 last=Environment.TickCount;
 if(mode!=i){voices.Clear();mode=i;}
 if(i==2&&f>0&&f<6){if(voices.Count>=12)voices.RemoveAt(0);voices.Add(new Voice{id=f+1});}
 if(!started&&i!=0){started=true;Thread t=new Thread(Mix);t.IsBackground=true;t.Start();}
}}
static void Mix(){
 IntPtr h=IntPtr.Zero;
 int hs=Marshal.SizeOf(typeof(Header)),frames=384;
 IntPtr[] headers=new IntPtr[3],blocks=new IntPtr[3];
 try{
 for(int i=1;i<=11;i++)using(var reader=new BinaryReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("s"+i))){
 reader.BaseStream.Position=44;byte[] raw=reader.ReadBytes((int)reader.BaseStream.Length-44);audio[i]=new short[raw.Length/2];Buffer.BlockCopy(raw,0,audio[i],0,raw.Length);}
 Format fmt=new Format{tag=1,ch=2,rate=22050,bytes=88200,align=4,bits=16};
 if(waveOutOpen(out h,-1,ref fmt,IntPtr.Zero,IntPtr.Zero,0)!=0)return;
 short[] mix=new short[frames*2];
 for(int i=0;i<3;i++){
 blocks[i]=Marshal.AllocHGlobal(frames*4);headers[i]=Marshal.AllocHGlobal(hs);
 Marshal.StructureToPtr(new Header{data=blocks[i],size=frames*4},headers[i],false);
 if(waveOutPrepareHeader(h,headers[i],hs)!=0)return;}
 int k=0;int offset=(int)Marshal.OffsetOf(typeof(Header),"flags");
 while(true){
 if((Marshal.ReadInt32(headers[k],offset)&16)!=0){Thread.Sleep(3);continue;}
 lock(voices){
 if(unchecked(Environment.TickCount-last)>1500){mode=0;voices.Clear();return;}
 double activity=heat*.01;
 double bass=mode==0?0:mode==1?.47:.43+.135*activity;
 double rhythm=mode==0?0:mode==1?.32:Math.Min(.91,.15+activity*.94);
 double grit=mode<2?0:Math.Min(.99,Math.Max(0,activity-.13)*1.64);
 double top=mode<2?0:Math.Min(1,Math.Max(0,activity-.5)*2.05);
 for(int p=0;p<mix.Length;p+=2){
 volume+=(bass-volume)*.00059;
 beat+=(rhythm-beat)*.00017;
 lead+=(grit-lead)*.00015;
 climax+=(top-climax)*.00018;
 int target=mode==1?0:track;
 if(current!=target){
  fade-=.0003;
  if(fade<=0){current=target;pos=0;fade=0;low[0]=low[1]=0;}
 }else fade=Math.Min(1,fade+.00022);
 for(int ch=0;ch<2;ch++){
 double a;
 if(current!=0){
  double sample=audio[9+current][pos];
  low[ch]+=(sample-low[ch])*.16;
  a=(low[ch]+(sample-low[ch])*(.16+.72*beat+.12*climax))*(volume+.13*lead);
 }else a=audio[1][pos]*volume+audio[7][pos]*beat+audio[8][pos]*lead+audio[9][pos]*climax;
 mix[p+ch]=(short)Math.Max(-31000,Math.Min(31000,a*fade));
 if(++pos==audio[current==0?1:9+current].Length)pos=0;
 }}
 for(int j=voices.Count-1;j>=0;j--){
 Voice v=voices[j];short[] samples=audio[v.id];
 for(int p=0;p<mix.Length;p++){
 if(v.pos==samples.Length){if(v.id==1)v.pos=0;else{voices.RemoveAt(j);break;}}
 int a=mix[p]+samples[v.pos++];mix[p]=(short)Math.Min(32000,Math.Max(-32000,a));}
 }}
 Marshal.Copy(mix,0,blocks[k],mix.Length);
 if(waveOutWrite(h,headers[k],hs)!=0)return;k=(k+1)%3;
 }
 }finally{
 if(h!=IntPtr.Zero){waveOutReset(h);for(int i=0;i<3;i++){if(headers[i]!=IntPtr.Zero){waveOutUnprepareHeader(h,headers[i],hs);Marshal.FreeHGlobal(headers[i]);}if(blocks[i]!=IntPtr.Zero)Marshal.FreeHGlobal(blocks[i]);}waveOutClose(h);}
 lock(voices){started=false;}
 }
}
}
