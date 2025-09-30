// ==UserScript==
// @name         Farm & GET_NEIGHBORS_INFO Manager
// @namespace    AhmedKhaled.Scripts
// @version      1.4
// @description  تتبع GET_NEIGHBORS_INFO وإرسالها تلقائيًا مع عداد، والدخول لأي مزرعة باستخدام signed_request
// @match        *.centurygames.com/*
// @grant        unsafeWindow
// @run-at       document-start
// ==/UserScript==

(function(){
    'use strict';

    let trackedFids = '';
    let trackedFidsHash = '';
    let captured = false;

    // --- CSS للواجهة ---
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes fadeIn{from{opacity:0;transform:scale(0.9);}to{opacity:1;transform:scale(1);}}
        #dr-toggle{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#4CAF50;color:white;border:none;border-radius:50%;width:60px;height:60px;font-size:26px;font-weight:bold;cursor:pointer;box-shadow:0 4px 10px rgba(0,0,0,0.2);z-index:9999;transition:transform 0.2s;}
        #dr-toggle:hover{transform:translateX(-50%) scale(1.1);}
        #dr-panel{display:none;animation:fadeIn 0.3s ease;position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#f0fff0;border:2px solid #4CAF50;border-radius:12px;padding:20px;width:380px;box-shadow:0 4px 15px rgba(0,0,0,0.2);font-family:'Cairo',sans-serif;text-align:center;z-index:10000;}
        #dr-panel .dr-header{font-size:20px;font-weight:bold;color:#2e7d32;margin-bottom:10px;}
        #dr-close{position:absolute;top:5px;right:10px;background:none;border:none;color:#c00;font-size:28px;font-weight:bold;cursor:pointer;}
        input, select{padding:8px;font-size:14px;border-radius:6px;border:1px solid #ccc;width:90%;margin-bottom:10px;}
        button.action-btn{background:#4CAF50;color:white;border:none;padding:10px 15px;font-size:16px;border-radius:8px;cursor:pointer;margin-bottom:5px;}
        button.send-btn{background:#ff6b00;color:white;border:none;padding:10px;width:100%;border-radius:5px;margin-bottom:5px;cursor:pointer;}
    `;
    document.head.appendChild(style);

    // --- أيقونة فتح الواجهة ---
    const toggleBtn = document.createElement("button");
    toggleBtn.id = "dr-toggle";
    toggleBtn.textContent = "🌾";
    document.body.appendChild(toggleBtn);

    // --- لوحة التحكم ---
    const panel = document.createElement("div");
    panel.id = "dr-panel";
    panel.innerHTML = `
        <button id="dr-close" title="إغلاق">×</button>
        <div class="dr-header">بواسطة د. أحمد خالد</div>

        <div style="font-size:14px;line-height:1.5;margin-bottom:10px;">
            <b>GET_NEIGHBORS_INFO Tracker:</b>
        </div>

        <!-- الحقول مخفية -->
        <input type="hidden" id="gnFids">
        <input type="hidden" id="gnFidsHash">

        <!-- واجهة العداد وعدد مرات الإرسال -->
        <input type="number" id="gnTimes" value="1" placeholder="عدد مرات الإرسال">
        <button id="gnSend" class="send-btn">إرسال</button>
        <div id="send-counter" style="margin:10px 0;font-weight:bold;color:#2e7d32;"></div>

        <hr>
        <div style="font-size:14px;line-height:1.5;margin-bottom:10px;">
            <b>الدخول لأي مزرعة:</b>
        </div>
        <select id="farm-type">
            <option value="us">🌾 فاميلي</option>
            <option value="th">🌸 هابي</option>
            <option value="fr">🌟 سوبر فارم</option>
        </select>
        <input type="text" id="signed-request-input" placeholder="ألصق هنا signed_request">
        <button id="switch-btn" class="action-btn">🚀 دخول للمزرعة</button>
    `;
    document.body.appendChild(panel);

    // --- أحداث فتح/إغلاق الواجهة ---
    toggleBtn.onclick = () => { panel.style.display = panel.style.display==="block"?"none":"block"; };
    document.getElementById("dr-close").onclick = () => { panel.style.display="none"; };

    // --- إرسال GET_NEIGHBORS_INFO مع عداد ---
    document.getElementById("gnSend").onclick = async () => {
        const fids = trackedFids;
        const fidsHash = trackedFidsHash;
        let times = parseInt(document.getElementById('gnTimes').value);
        if(!fids || !fidsHash || !times) return alert('لم يتم اكتشاف fids أو fids_hash بعد أو أدخل عدد صحيح للمرات');

        const counterDiv = document.getElementById('send-counter');
        for(let i=1; i<=times; i++){
            try{
                unsafeWindow.NetUtils.loadAmfUrl(unsafeWindow.HttpConst.GET_NEIGHBORS_INFO, {fids,fids_hash:fidsHash});
            }catch(e){console.error(e);}
            counterDiv.textContent = `تم الإرسال ${i} من ${times}`;
            await new Promise(r => setTimeout(r, 1000));
        }
        alert(`تم إرسال GET_NEIGHBORS_INFO ${times} مرات بنجاح`);
    };

    // --- دخول أي مزرعة ---
    document.getElementById("switch-btn").onclick = () => {
        const sr = document.getElementById("signed-request-input").value.trim();
        const type = document.getElementById("farm-type").value;
        if(!sr) return alert("يرجى إدخال signed_request أولاً");

        let actionUrl = "https://farm-us.centurygames.com";
        if(type==="th") actionUrl="https://farm-th.centurygames.com";
        else if(type==="fr") actionUrl="https://farm-fr.centurygames.com";

        const form = document.createElement("form");
        form.method="POST"; form.action=actionUrl; form.style.display="none";
        const input = document.createElement("input");
        input.name="signed_request"; input.value=sr;
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
    };

    // --- تتبع أول GET_NEIGHBORS_INFO ---
    const interval = setInterval(() => {
        if(unsafeWindow.NetUtils && unsafeWindow.NetUtils.loadAmfUrl && unsafeWindow.HttpConst && unsafeWindow.HttpConst.GET_NEIGHBORS_INFO){
            clearInterval(interval);
            const originalLoad = unsafeWindow.NetUtils.loadAmfUrl;
            unsafeWindow.NetUtils.loadAmfUrl = function(url, params){
                if(url===unsafeWindow.HttpConst.GET_NEIGHBORS_INFO && !captured){
                    captured=true;
                    trackedFids = params.fids||'';
                    trackedFidsHash = params.fids_hash||'';
                    console.log('Tracked GET_NEIGHBORS_INFO:', trackedFids, trackedFidsHash);
                }
                return originalLoad.apply(this, arguments);
            };
        }
    }, 200);

})();
