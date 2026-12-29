package com.mcharipar.scraprush;

import android.webkit.*;
import android.os.*;
import android.view.*;
import android.hardware.*;
import android.hardware.display.DisplayManager;
import android.graphics.*;
import android.hardware.input.InputManager;
import java.io.IOException;

public class Game extends android.app.Activity {
    private WebView game;
    private static final String ROOT = "https://scrap.invalid/";

    private final int[] codes = {96,97,99,100,102,103,104,105,109,108,106,107,19,20,21,22};
    private int device=-1, keys, axes, edges;
    private float lx,ly,rx,ry;
    private boolean queued;
    private Vibrator motor;
    private final InputManager.InputDeviceListener listener = new InputManager.InputDeviceListener(){
        public void onInputDeviceAdded(int id){}
        public void onInputDeviceChanged(int id){}
        public void onInputDeviceRemoved(int id){if(device==id){clearInput();startMotion(null);}}
    };
    private void clearInput(){
        device=-1;
        keys=axes=edges=0;
        lx=ly=rx=ry=0;
        cancelMotors();
        game.evaluateJavascript("window.androidPad?.()",null);
    }
    private void select(InputDevice pad){
        if(device!=pad.getId()){
            clearInput();
            device=pad.getId();
            startMotion(pad);
        }
        if(queued)return;
        queued=true;
        game.postOnAnimation(()->{
            queued=false;
            InputDevice d=InputDevice.getDevice(device);
            if(d==null)return;
            String name=d.getVendorId()==0x54c?"PlayStation":d.getVendorId()==0x57e?"Switch":
                d.getVendorId()==0x2dc8?"8BitDo":d.getName();
            game.evaluateJavascript("window.androidPad?.("+device+","+org.json.JSONObject.quote(name)+","+
                (keys|axes)+","+edges+",["+lx+","+ly+","+rx+","+ry+"])",null);
            edges=0;
        });
    }
    public boolean dispatchKeyEvent(KeyEvent e){
        InputDevice pad=e.getDevice();
        if(pad!=null && (pad.supportsSource(InputDevice.SOURCE_GAMEPAD)||pad.supportsSource(InputDevice.SOURCE_JOYSTICK))){
            for(int i=0;i<codes.length;i++)if(e.getKeyCode()==codes[i]){
                select(pad);
                int bit=1<<i;
                if(e.getAction()==KeyEvent.ACTION_DOWN){keys|=bit;edges|=bit;}
                else keys&=~bit;
                return true;
            }
        }
        return super.dispatchKeyEvent(e);
    }
    public boolean dispatchGenericMotionEvent(MotionEvent e){
        InputDevice pad=e.getDevice();
        if(pad==null||!e.isFromSource(InputDevice.SOURCE_JOYSTICK))return super.dispatchGenericMotionEvent(e);
        select(pad);
        lx=e.getAxisValue(MotionEvent.AXIS_X);
        ly=e.getAxisValue(MotionEvent.AXIS_Y);
        boolean z=pad.getMotionRange(MotionEvent.AXIS_RZ)!=null;
        rx=e.getAxisValue(z?MotionEvent.AXIS_Z:MotionEvent.AXIS_RX);
        ry=e.getAxisValue(z?MotionEvent.AXIS_RZ:MotionEvent.AXIS_RY);
        float x=e.getAxisValue(MotionEvent.AXIS_HAT_X), y=e.getAxisValue(MotionEvent.AXIS_HAT_Y);
        axes=(x<-.5?16384:x>.5?32768:0)|(y<-.5?4096:y>.5?8192:0);
        if(Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER),e.getAxisValue(MotionEvent.AXIS_BRAKE))>.22)axes|=64;
        if(Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER),e.getAxisValue(MotionEvent.AXIS_GAS))>.22)axes|=128;
        return true;
    }
    private SensorManager sensors;
    private boolean padGyro;
    private final SensorEventListener listenerGyro=new SensorEventListener(){
        public void onAccuracyChanged(Sensor s,int accuracy){}
        public void onSensorChanged(SensorEvent event){
            float x=event.values[0],y=event.values[1];
            if(!padGyro){
                int rot=getWindowManager().getDefaultDisplay().getRotation();
                float a=x;
                if(rot==Surface.ROTATION_90){x=-y;y=a;}
                if(rot==Surface.ROTATION_180){x=-x;y=-y;}
                if(rot==Surface.ROTATION_270){x=y;y=-a;}
            }
            game.evaluateJavascript("window.tabletMotion?.("+x+","+y+","+padGyro+")",null);
        }
    };
    private boolean motionFrom(SensorManager manager){
        sensors=manager;
        if(manager==null)return false;
        Sensor sensor=manager.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
        return sensor!=null && manager.registerListener(listenerGyro,sensor,20000);
    }
    private void startMotion(InputDevice pad){
        if(sensors!=null)sensors.unregisterListener(listenerGyro);
        padGyro=false;
        if(motionSource!=1 && Build.VERSION.SDK_INT>=31 && pad!=null){
            try {padGyro=motionFrom(pad.getSensorManager());}catch(RuntimeException ignored){}
        }
        if(!padGyro&&motionSource!=2)motionFrom(getSystemService(SensorManager.class));
    }
    private VibratorManager motors;
    private void cancelMotors(){
        if(motors!=null)motors.cancel();
        if(motor!=null)motor.cancel();
        motors=null;motor=null;
    }
    private String rumble(int kind){
        cancelMotors();
        if(kind<1||kind>8||!hasWindowFocus())return "OFF";
        InputDevice pad=InputDevice.getDevice(device);
        int amp=Math.max(1,255*strength/100);
        int duration=30+strength*70/100;
        VibrationEffect effect=kind==3?
            VibrationEffect.createWaveform(new long[]{0,260*duration/100,60,190*duration/100,60,120*duration/100},new int[]{0,amp,0,amp,0,amp},-1):
            VibrationEffect.createOneShot(new long[]{0,70,235,0,90,160,38,85,310}[kind]*duration/100,amp);
        android.media.AudioAttributes attr=new android.media.AudioAttributes.Builder()
            .setUsage(android.media.AudioAttributes.USAGE_GAME).build();
        if(motorSource!=1&&pad!=null){
            if(Build.VERSION.SDK_INT>=31){
                motors=pad.getVibratorManager();
                if(motors.getVibratorIds().length>0){
                    motors.vibrate(CombinedVibration.createParallel(effect));
                    return "CONTROLLER";
                }
            }
            motor=pad.getVibrator();
            if(motor!=null&&motor.hasVibrator()){
                motor.vibrate(effect,attr);
                return "CONTROLLER";
            }
        }
        if(motorSource==2)return "NO PAD MOTOR";
        motor=(Vibrator)getSystemService(VIBRATOR_SERVICE);
        if(motor==null||!motor.hasVibrator())return "NO MOTOR";
        motor.vibrate(effect,attr);
        return "TABLET";
    }
    // Claim the built-in pad before the first stick motion on dual-screen handhelds.
    private void findHandheldPad(){
        if(!foreground||device!=-1||radar==null)return;
        for(int id:InputDevice.getDeviceIds()){
            InputDevice d=InputDevice.getDevice(id);
            if(d!=null&&!d.isVirtual()&&d.supportsSource(InputDevice.SOURCE_GAMEPAD)
                    &&d.supportsSource(InputDevice.SOURCE_JOYSTICK)){
                select(d);
                return;
            }
        }
    }
    private int motionSource, motorSource, strength=100;
    private boolean lowerEnabled, foreground;
    private android.app.Presentation panel;
    private Radar radar;
    private void closePanel(){
        if(panel!=null)panel.dismiss();
        panel=null;radar=null;
        game.evaluateJavascript("window.lowerActive=false",null);
    }
    private void showPanel(){
        if(!lowerEnabled||!foreground){closePanel();return;}
        if(panel!=null&&panel.isShowing())return;
        DisplayManager dm=getSystemService(DisplayManager.class);
        for(Display d:dm.getDisplays()){
            if(d.getDisplayId()==Display.DEFAULT_DISPLAY||d.getState()==Display.STATE_OFF)continue;
            Display.Mode mode=d.getMode();
            float ratio=(float)mode.getPhysicalWidth()/mode.getPhysicalHeight();
            if(ratio<.72f||ratio>1.38f)continue;
            try{
                panel=new android.app.Presentation(this,d);
                panel.getWindow().addFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                radar=new Radar(panel.getContext());
                panel.setContentView(radar);
                panel.show();
                findHandheldPad();
                game.evaluateJavascript("window.lowerActive=true",null);
                panel.getWindow().getDecorView().setSystemUiVisibility(5894);
                return;
            }catch(RuntimeException unavailable){closePanel();}
        }
    }
    private final DisplayManager.DisplayListener displays=new DisplayManager.DisplayListener(){
        public void onDisplayAdded(int id){showPanel();}
        public void onDisplayRemoved(int id){if(panel!=null&&panel.getDisplay().getDisplayId()==id)closePanel();}
        public void onDisplayChanged(int id){if(id!=0)showPanel();}
    };
    private class Radar extends View{
        final Paint brush=new Paint(Paint.ANTI_ALIAS_FLAG);
        String title="SCRAP RUSH",weapon="FIELD MONITOR",status="START A RUN";
        boolean playing,spent;
        int[] dots=new int[0];
        Radar(android.content.Context context){
            super(context);
            brush.setTypeface(Typeface.DEFAULT_BOLD);
            brush.setTextAlign(Paint.Align.CENTER);
        }
        void text(Canvas c,String s,float x,float y,int size,int color){
            brush.setColor(color);brush.setTextSize(size);c.drawText(s,x,y,brush);
        }
        protected void onDraw(Canvas c){
            c.drawColor(0xff09121b);
            c.scale(getWidth()/600f,getHeight()/600f);
            int gold=0xffffbb46,mint=0xff64e5d4,white=0xffedf4fa;
            text(c,title,300,48,30,gold);
            brush.setColor(0xff234451);brush.setStrokeWidth(3);brush.setStyle(Paint.Style.STROKE);
            for(int r=50;r<=150;r+=50)c.drawCircle(300,222,r,brush);
            c.drawLine(145,222,455,222,brush);c.drawLine(300,67,300,377,brush);
            brush.setStyle(Paint.Style.FILL);
            for(int i=0;i+1<dots.length;i+=2){
                float a=dots[i],b=dots[i+1],k=150f/Math.max(32f,(float)Math.hypot(a,b));
                brush.setColor(0xffff6247);c.drawCircle(300+a*k,222+b*k,8,brush);
            }
            text(c,"▲",300,230,27,mint);
            text(c,status,300,410,30,white);
            text(c,weapon,300,455,31,mint);
            String[] labels={"SWAP","RELOAD",spent?"EMPTY":"GRENADE"};
            for(int i=0;i<3;i++){
                brush.setColor(0xff203546);
                c.drawRoundRect(8+i*200,483,192+i*200,586,12,12,brush);
                text(c,labels[i],100+i*200,545,28,playing&&!(spent&&i==2)?gold:0xff81919d);
            }
        }
        public boolean onTouchEvent(MotionEvent event){
            if(playing&&event.getAction()==MotionEvent.ACTION_DOWN&&event.getY()>getHeight()*.805)
                game.evaluateJavascript("window.lowerAction?.("+(int)(3*event.getX()/getWidth())+")",null);
            return true;
        }
    }
    public class Feedback {
        @JavascriptInterface public void configure(int motion,int motor,int power,boolean lower){
            runOnUiThread(()->{
                motionSource=motion;motorSource=motor;strength=Math.max(1,Math.min(100,power));
                lowerEnabled=lower;
                if(foreground)startMotion(InputDevice.getDevice(device));
                showPanel();
                game.evaluateJavascript("window.lowerActive="+(panel!=null&&panel.isShowing()),null);
            });
        }
        @JavascriptInterface public void monitor(String title,String status,String weapon,boolean playing,boolean spent,String points){
            runOnUiThread(()->{
                if(radar==null)return;
                radar.title=title;radar.status=status;radar.weapon=weapon;radar.playing=playing;radar.spent=spent;
                String[] data=points.split(",");
                radar.dots=new int[data.length/2*2];
                for(int i=0;i<radar.dots.length;i++)try{radar.dots[i]=Integer.parseInt(data[i]);}catch(NumberFormatException invalid){return;}
                radar.invalidate();
            });
        }

        @JavascriptInterface public void pulse(int kind){
            runOnUiThread(()->{
                String route;
                try{route=rumble(kind);}catch(RuntimeException e){route="UNAVAILABLE";}
                game.evaluateJavascript("window.rumbleRoute='"+route+"'",null);
            });
        }
    }
    public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setKeepScreenOn(true);
        game.addJavascriptInterface(new Feedback(),"AndroidFeedback");
        getSystemService(InputManager.class).registerInputDeviceListener(listener,null);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        game.setWebViewClient(new WebViewClient() {
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if ((ROOT+"exit").equals(request.getUrl().toString())) finish();
                return true;
            }
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if ((ROOT+"game.html").equals(url)) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("game.html"));
                    } catch (IOException e) { throw new IllegalStateException(e); }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        getSystemService(DisplayManager.class).registerDisplayListener(displays,null);
        setContentView(game);
        game.loadUrl(ROOT+"game.html");
    }

    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    public void onBackPressed() {
        game.evaluateJavascript("window.tabletBack?.()", null);
    }
    protected void onPause() {
        game.evaluateJavascript("window.tabletPause?.()", null);
        clearInput();
        if(sensors!=null)sensors.unregisterListener(listenerGyro);
        foreground=false;closePanel();game.onPause();
        super.onPause();
    }
    protected void onResume() {
        super.onResume();
        game.onResume();foreground=true;showPanel();
        startMotion(InputDevice.getDevice(device));
        findHandheldPad();
    }
    protected void onDestroy() {
        getSystemService(InputManager.class).unregisterInputDeviceListener(listener);
        getSystemService(DisplayManager.class).unregisterDisplayListener(displays);
        game.destroy();
        super.onDestroy();
    }
}
