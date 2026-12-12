// Google Analytics 4 for jackobeers.com (property under rhyshume1997@gmail.com).
// Consent Mode: everything starts denied, so no analytics cookies are set until the visitor says yes (UK PECR).
export const GA_ID = "G-0N2QKWFPTH";
export const CONSENT_KEY = "jo_consent";

export const GA_SCRIPT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
try{if(localStorage.getItem('${CONSENT_KEY}')==='granted')gtag('consent','update',{analytics_storage:'granted'})}catch(e){}
gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`;
