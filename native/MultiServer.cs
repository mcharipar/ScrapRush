using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Diagnostics;
using System.Reflection;
class Bridge{
static readonly object gate=new object();
static long revision=-1;
static string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SiegeScrapRush");
static string checkpoint=Path.Combine(folder,"campaign.dat");
static string Layouts(){
 lock(gate){
 var entries=new System.Collections.Generic.List<string>();
 string tune=Path.Combine(folder,"tuning.txt");
 if(File.Exists(tune)){
  string[] v=File.ReadAllText(tune).Split('/');
  if(v.Length==2&&System.Text.RegularExpressions.Regex.IsMatch(v[0]+"/"+v[1],"^[1-9][0-9]{1,2}/[1-9][0-9]{1,2}$"))
   entries.Add("\"tuning\":{\"gain\":"+v[0]+",\"power\":"+v[1]+"}");
 }
 for(int i=0;i<5;i++){
 string file=Path.Combine(folder,"pad"+i+".txt");
 if(!File.Exists(file))continue;
 string saved=File.ReadAllText(file);
 if(System.Text.RegularExpressions.Regex.IsMatch(saved,"^[0-4][01]$"))
 entries.Add("\""+i+"\":["+saved[0]+","+(saved[1]=='1'?"true":"false")+"]");
 }
 return "{"+string.Join(",",entries)+"}";
 }}
static string Load(){
lock(gate){return File.Exists(checkpoint)?Convert.ToBase64String(File.ReadAllBytes(checkpoint)):"";}}
static string Store(StreamReader reader,long id){
string line;int n=0;
while(!string.IsNullOrEmpty(line=reader.ReadLine()))if(line.StartsWith("Content-Length:",StringComparison.OrdinalIgnoreCase))int.TryParse(line.Substring(15),out n);
if(n<1||n>524288)return "false";
char[] buf=new char[n];if(reader.ReadBlock(buf,0,n)!=n)return "false";
lock(gate){
if(id<=revision)return "true";
Directory.CreateDirectory(folder);
string tmp=checkpoint+"."+Guid.NewGuid().ToString("N");
File.WriteAllText(tmp,new string(buf),new UTF8Encoding(false));
if(File.Exists(checkpoint))File.Replace(tmp,checkpoint,null);else File.Move(tmp,checkpoint);
revision=id;return "true";}}

[DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd,StringBuilder title,int length);
[DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
[DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd,uint msg,IntPtr key,IntPtr data);
static bool ToggleScreen(){
 var hwnd=GetForegroundWindow();
 var title=new StringBuilder(256);
 GetWindowText(hwnd,title,title.Capacity);
 if(!title.ToString().Contains("Siege | Scrap Rush"))return false;
 uint pid;
 GetWindowThreadProcessId(hwnd,out pid);
 try{
 using(var proc=Process.GetProcessById((int)pid)){
 if(proc.ProcessName!="msedge"&&proc.ProcessName!="chrome")return false;
 }
 }catch(ArgumentException){return false;}
 // Send F11 only to the focused game window.
 return GetForegroundWindow()==hwnd&&PostMessage(hwnd,0x100,(IntPtr)0x7A,(IntPtr)0x00570001)
 &&PostMessage(hwnd,0x101,(IntPtr)0x7A,(IntPtr)0xC0570001L);
}
static void Main(string[] args){
if(args.Length>0&&args[0]=="--sandbox-test"){folder=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"HavocTestProfile");Extras.file=Path.Combine(folder,"scores2.txt");checkpoint=Path.Combine(folder,"campaign.dat");}
MultiPad.Start();Direct.Start();Direct.Output();var server=new TcpListener(IPAddress.Loopback,0);server.Start();
string route="/"+Guid.NewGuid().ToString("N")+"/";
string url="http://127.0.0.1:"+((IPEndPoint)server.LocalEndpoint).Port+route;
string edge=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),@"Microsoft\Edge\Application\msedge.exe");
if(args.Length>0&&args[0].StartsWith("--"))Console.WriteLine(url);
else if(File.Exists(edge))Process.Start(edge,"--app="+url+" --start-maximized");else Process.Start(url);
string html=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("game")).ReadToEnd();
DateTime end=DateTime.UtcNow.AddSeconds(60);
while(DateTime.UtcNow<end){
if(!server.Pending()){System.Threading.Thread.Sleep(4);continue;}
var client=server.AcceptTcpClient();
System.Threading.ThreadPool.QueueUserWorkItem(delegate{
using(client)try{
client.ReceiveTimeout=1500;client.SendTimeout=1500;
var stream=client.GetStream();var reader=new StreamReader(stream);
string req=reader.ReadLine()??"";bool home=req=="GET "+route+" HTTP/1.1",pad=req=="GET "+route+"pad HTTP/1.1";
string board=null;
if(req=="POST "+route+"fullscreen HTTP/1.1"){board=ToggleScreen()?"true":"false";pad=true;}
bool quit=req=="POST "+route+"exit HTTP/1.1";
if(quit){board="true";pad=true;Direct.Effect(0,-1);Extras.Tick(0,0);}
var write=System.Text.RegularExpressions.Regex.Match(req??"","^POST "+route+"save/([0-9]{1,16}) HTTP/1[.]1$");
if(write.Success){board=Store(reader,long.Parse(write.Groups[1].Value));pad=true;}

var tune=System.Text.RegularExpressions.Regex.Match(req,"^POST "+route+"tune/([1-9][0-9]{1,2}/[1-9][0-9]{1,2}) HTTP/1[.]1$");
if(tune.Success){lock(gate){Directory.CreateDirectory(folder);File.WriteAllText(Path.Combine(folder,"tuning.txt"),tune.Groups[1].Value);}pad=true;}
var layout=System.Text.RegularExpressions.Regex.Match(req,"^POST "+route+"layout/([0-4])/([0-4])/([01]) HTTP/1[.]1$");
if(layout.Success){lock(gate){
 Directory.CreateDirectory(folder);
 File.WriteAllText(Path.Combine(folder,"pad"+layout.Groups[1].Value+".txt"),layout.Groups[2].Value+layout.Groups[3].Value);
 board="true";pad=true;}}
var rank=System.Text.RegularExpressions.Regex.Match(req??"","^GET "+route+"scores/([0-9]{1,9},[0-9]{1,7},[0-9]{1,9},[A-Z0-9_-]{1,8})? HTTP/1[.]1$");
if(rank.Success){board=Extras.Scores(rank.Groups[1].Value);pad=true;}
var match=System.Text.RegularExpressions.Regex.Match(req??"","^GET "+route+"pad/([0-8])/([0-8])/([0-3])/([01])/([0-6])/([0-9]{1,3})/(-?[0-9]{1,9})/([0-9]{1,3}) HTTP/1[.]1$");if(match.Success){pad=true;int fx=int.Parse(match.Groups[2].Value);
int trigger=int.Parse(match.Groups[5].Value),audioMode=int.Parse(match.Groups[3].Value);
int mix=int.Parse(match.Groups[6].Value);Extras.radio=mix>=101;Extras.heat=mix%101;Extras.Tick(audioMode,trigger<3?trigger:trigger+1);
if(fx==3)Extras.Tick(audioMode,3);
Direct.power=Math.Min(100,int.Parse(match.Groups[8].Value));
int target=int.Parse(match.Groups[7].Value);
if(target!=MultiPad.target){Direct.Effect(0,-1);MultiPad.target=target;}
if(match.Groups[4].Value=="0"||target<0)fx=-1;
Direct.Effect(int.Parse(match.Groups[1].Value),fx);}if(!home&&!pad)return;
if(!write.Success)while(!string.IsNullOrEmpty(reader.ReadLine())){}
end=DateTime.UtcNow.AddSeconds(60);
byte[] body=Encoding.UTF8.GetBytes(board!=null?board:home?html.Replace("__PAD_PREFS__",Layouts()).Replace("__DATA__",Load()).Replace("__SCORES__",Extras.Scores("")):"["+Direct.Read()+",\""+Direct.status+"\","+MultiPad.Read()+"]");
byte[] header=Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: "+(home?"text/html; charset=utf-8":"application/json")+"\r\nCache-Control: no-store\r\nContent-Length: "+body.Length+"\r\nConnection: close\r\n\r\n");
stream.Write(header,0,header.Length);stream.Write(body,0,body.Length);if(quit){stream.Flush();System.Threading.Thread.Sleep(170);Environment.Exit(0);}
}catch(IOException){}catch(UnauthorizedAccessException){}catch(SocketException){}
});
}
}}



