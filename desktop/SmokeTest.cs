#if TEST
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

// Included only in the optional test build. Exercise the same embedded page on
// a separate profile. This leaves the player's save data and screenshots alone.
partial class GameWindow
{
    protected override bool ShowWithoutActivation { get { return true; } }

    static async Task PressFullScreen(CoreWebView2 web)
    {
        // Use a real browser key event so the Fullscreen API receives a user
        // gesture. The key goes to this test WebView only, never to the system.
        foreach (string kind in new[] { "keyDown", "keyUp" })
            await web.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent",
                "{\"type\":\"" + kind + "\",\"key\":\"f\",\"code\":\"KeyF\",\"windowsVirtualKeyCode\":70}");
        await Task.Delay(450);
    }

    void HookTest(CoreWebView2 web)
    {
        File.WriteAllText("result.log", "WebView2 ready\r\n");
        var timer = new System.Windows.Forms.Timer { Interval = 60000 };
        timer.Tick += (s, e) => { timer.Stop(); Program.Fail(new TimeoutException()); Close(); };
        timer.Start();
        web.NavigationCompleted += async (s, evt) =>
        {
            try
            {
                if (!evt.IsSuccess) throw new Exception(evt.WebErrorStatus.ToString());
                for (int i = 0; i < 120; i++)
                {
                    if (await web.ExecuteScriptAsync(@"Boolean(document.querySelector('#load')?.hidden ||
                         (!document.querySelector('#load') && document.querySelector('canvas')))") == "true") break;
                    await Task.Delay(250);
                }
                File.AppendAllText("result.log", await web.ExecuteScriptAsync(@"(()=>{
                    const c=document.querySelector('#view') || document.querySelector('canvas');
                    const gl=c?.getContext('webgl2'), info=gl?.getExtension('WEBGL_debug_renderer_info');
                    return {loaded:document.querySelector('#load')?.hidden,name:document.title,
                        size:[innerWidth,innerHeight],resolution:[c?.width,c?.height],renderer:
                        info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown',visibility:document.visibilityState};
                })()") + "\r\n");
                if (Environment.GetEnvironmentVariable("ZIT_SPEECH_ONLY") == "1")
                {
                    foreach (var line in new[] { "扎啤吧，郑科这么好看的", "其实郑科我天天来，我还有郑科的会员呢" })
                    {
                        var found = false;
                        for (var i = 0; i < 56 && !found; i++)
                        {
                            await Task.Delay(250);
                            found = await web.ExecuteScriptAsync(@"(()=>{
                                const b=document.querySelector('#speech span'), r=b.getBoundingClientRect();
                                return b.textContent==='" + line + @"' && r.width>50 && r.top>0 && r.bottom<innerHeight &&
                                 b.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
                            })()") == "true";
                        }
                        if (!found) throw new Exception("Missing speech: " + line);
                        File.AppendAllText("result.log", "Visible: " + line + "\r\n");
                        using (var shot = File.Create("speech-" + line.Length + ".png"))
                            await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, shot);
                    }
                    await web.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyY',key:'y'}))");
                    if (await web.ExecuteScriptAsync("document.querySelector('#speech:not([hidden]) span')?.textContent==='扎啤吧，郑科这么好看的'") != "true")
                        throw new Exception("Speech shortcut failed");
                    File.AppendAllText("result.log", "Y passed\r\n");
                    return;
                }
                using (var shot = File.Create("preview.png"))
                    await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, shot);
                await web.ExecuteScriptAsync(@"(()=>{
                    const gl=(document.querySelector('#view') || document.querySelector('canvas')).getContext('webgl2');
                    const clear=gl.clear, rendered=[];
                    gl.clear=function(mask){
                        if((mask & gl.COLOR_BUFFER_BIT) && gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null)
                            rendered.push(performance.now());
                        return clear.call(this,mask);
                    };
                    window.drawnMs=rendered;
                    const frames=[performance.now()];
                    function sample(t){frames.push(t);if(t-frames[0]<5500)requestAnimationFrame(sample)}
                    window.framesMs=frames;requestAnimationFrame(sample);
                    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA',key:'a'}));
                })()");
                await Task.Delay(5700);
                File.AppendAllText("result.log", await web.ExecuteScriptAsync(@"(()=>{
                    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyA',key:'a'}));
                    let frames=window.framesMs;const times=frames.slice(1).map((f,i)=>f-frames[i]).sort((a,b)=>a-b);
                    const rendered=window.drawnMs.filter(t=>t<=frames.at(-1));
                    return {frames:times.length,fps:Math.round(times.length*10000/(frames.at(-1)-frames[0]))/10,
                        canvasFrames:rendered.length,canvasFps:Math.round(rendered.length*10000/(frames.at(-1)-frames[0]))/10,
                        median:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)]}
                })()") + "\r\n");
                var files = Directory.Exists(Program.Pictures) ? Directory.GetFiles(Program.Pictures, "*.png") : new string[0];
                // Return from the benchmark walk, take a stamped portrait and
                // verify the same download path exposed to a player.
                await web.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',key:'r'}))");
                await Task.Delay(240);
                await web.ExecuteScriptAsync("document.querySelector('#snap')?.click()");
                File.AppendAllText("result.log", "Check-in = " + await web.ExecuteScriptAsync("document.querySelector('#postcard')?.open") + "\r\n");
                await web.ExecuteScriptAsync("document.querySelector('#save')?.click();document.querySelector('#postcard .close')?.click()");
                string photo = null;
                // The WebView2 download is asynchronous. Wait for the PNG to
                // appear under its final name before opening the image.
                for (int i = 0; i < 60 && photo == null; i++)
                {
                    await Task.Delay(175);
                    if (Directory.Exists(Program.Pictures))
                        photo = Directory.GetFiles(Program.Pictures, "*.png").Except(files).FirstOrDefault();
                }
                if (photo != null)
                {
                    using (var image = System.Drawing.Image.FromFile(photo))
                        File.AppendAllText("result.log", String.Format("PNG captured = {0}x{1}\r\n",image.Width,image.Height));
                }
                else File.AppendAllText("result.log", "No new photo\r\n");
                await PressFullScreen(web);
                bool entered = web.ContainsFullScreenElement && fullscreen;
                File.AppendAllText("result.log", "Fullscreen = " + entered + " " + ClientSize + "\r\n");
                if (entered) await PressFullScreen(web);
                File.AppendAllText("result.log", "Window restored = " + (!web.ContainsFullScreenElement && !fullscreen) + "\r\n");
                await web.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM',key:'m'}))");
                await Task.Delay(300);
                File.AppendAllText("result.log", "Map open = " + await web.ExecuteScriptAsync("document.getElementById('map')?.open") + "\r\n");
                File.AppendAllText("result.log", "Done\r\n");
            }
            catch (Exception ex) { Program.Fail(ex); }
            finally { timer.Stop(); Close(); }
        };
    }
}
#endif
