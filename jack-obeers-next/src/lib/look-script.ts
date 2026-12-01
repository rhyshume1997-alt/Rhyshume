/**
 * Preview only. Decides which look the page uses (from ?look= or the tab's memory, default "behind") before the first paint, and
 * then gives the one visible hero title heading semantics.
 *
 * Why the second part: the homepage carries every hero variant, and only the one for the chosen look is shown. To keep a single h1 in the
 * page source, only the default hero ("behind") is a real h1. The other variants are paragraphs, and this script marks the one that is
 * actually in use as heading level 1, so the accessibility tree always has exactly one h1.
 * (LookGuard does the look part again for the 404 shell, where inline scripts do not run.)
 */
export const LOOK_SCRIPT = "try{var m=location.search.match(/[?&]look=(behind|original|classic|backbar|cinematic)/),l=m?m[1]:(sessionStorage.getItem('jo_look')||'behind');if(m)sessionStorage.setItem('jo_look',l);document.documentElement.dataset.look=l;sessionStorage.removeItem('jo_type');var t=location.search.match(/[?&]type=([a-c])/);if(t)document.documentElement.dataset.type=t[1];document.addEventListener('DOMContentLoaded',function(){var q={original:'.hero-copy .big',classic:'.hero-copy .big',backbar:'.bb-h1',cinematic:'.cin-h1'}[l],h=q&&document.querySelector(q);if(h){h.setAttribute('role','heading');h.setAttribute('aria-level','1')}})}catch(e){document.documentElement.dataset.look='behind'}";
