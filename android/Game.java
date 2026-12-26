package com.mcharipar.scraprush;

import android.webkit.*;
import android.os.*;
import android.view.*;
import android.hardware.*;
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
        if(Build.VERSION.SDK_INT>=31 && pad!=null){
            try {padGyro=motionFrom(pad.getSensorManager());}catch(RuntimeException ignored){}
        }
        if(!padGyro)motionFrom(getSystemService(SensorManager.class));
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
        VibrationEffect effect=kind==3?
            VibrationEffect.createWaveform(new long[]{0,260,60,190,60,120},-1):
            VibrationEffect.createOneShot(new long[]{0,70,235,0,90,160,38,85,310}[kind],255);
        android.media.AudioAttributes attr=new android.media.AudioAttributes.Builder()
            .setUsage(android.media.AudioAttributes.USAGE_GAME).build();
        if(pad!=null){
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
        motor=(Vibrator)getSystemService(VIBRATOR_SERVICE);
        if(motor==null||!motor.hasVibrator())return "NO MOTOR";
        motor.vibrate(effect,attr);
        return "TABLET";
    }
    public class Feedback {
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
        game.onPause();
        super.onPause();
    }
    protected void onResume() {
        super.onResume();
        game.onResume();
        startMotion(null);
    }
    protected void onDestroy() {
        getSystemService(InputManager.class).unregisterInputDeviceListener(listener);
        game.destroy();
        super.onDestroy();
    }
}
