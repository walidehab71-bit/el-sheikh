'use strict';
/* EL SHEIKH - client app. Menu comes from the server; every price here is re-checked server-side. */

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const EGP = (n) => n + ' ج.م';

const state = {
  menu: null,
  view: 'build',
  sel: {},
  cart: [],
  type: 'delivery',
  authed: false,
  orders: []
};

/* ------------------------------------------------------------ sandwich art */
const W = 148, L = 96, R = 244, CX = 170;

const ART = {
  bun: (y) => `<rect x="${L}" y="${y}" width="${W}" height="17" rx="8.5" fill="#E7AB63"/><rect x="${L}" y="${y + 10}" width="${W}" height="7" rx="3.5" fill="#D08F45"/>`,
  bunTop: (y) => `<path d="M${L} ${y + 15} q0 -35 74 -35 q74 0 74 35 z" fill="#EDB569"/>
    <path d="M${L} ${y + 15} q0 -35 74 -35 q74 0 74 35" fill="none" stroke="#D08F45" stroke-width="1.1"/>
    <g fill="#FFF3D8" opacity=".95">
      <ellipse cx="140" cy="${y - 6}" rx="3.2" ry="1.8"/><ellipse cx="160" cy="${y - 12}" rx="3.4" ry="1.9"/>
      <ellipse cx="182" cy="${y - 9}" rx="3.2" ry="1.8"/><ellipse cx="200" cy="${y - 4}" rx="3" ry="1.7"/>
      <ellipse cx="170" cy="${y - 2}" rx="3.2" ry="1.8"/><ellipse cx="128" cy="${y + 1}" rx="3" ry="1.7"/>
      <ellipse cx="212" cy="${y + 2}" rx="3" ry="1.7"/>
    </g>`,
  patty: (y) => `<rect x="${L - 4}" y="${y}" width="${W + 8}" height="14" rx="7" fill="#5B3A22"/>
    <path d="M${L + 4} ${y + 4.5} h${W - 8}" stroke="#7A5230" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
    <path d="M${L + 8} ${y + 9} h${W - 16}" stroke="#7A5230" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`,
  crispy: (y) => `<path d="M${L - 4} ${y + 14} q10 -13 22 -7 q11 6 21 -3 q10 -8 21 1 q10 9 22 0 q11 -8 21 2 q10 8 20 -1 v8 z" fill="#D9A03C"/>
    <path d="M${L - 4} ${y + 14} q10 -13 22 -7 q11 6 21 -3 q10 -8 21 1 q10 9 22 0 q11 -8 21 2 q10 8 20 -1" fill="none" stroke="#B57F26" stroke-width="1"/>`,
  grilled: (y) => `<rect x="${L - 2}" y="${y}" width="${W + 4}" height="13" rx="6" fill="#C98A4B"/>
    <g stroke="#8B5A2B" stroke-width="1.6" opacity=".7"><path d="M${L + 12} ${y + 2} l-7 9"/><path d="M${L + 34} ${y + 2} l-7 9"/><path d="M${L + 56} ${y + 2} l-7 9"/><path d="M${L + 78} ${y + 2} l-7 9"/><path d="M${L + 100} ${y + 2} l-7 9"/><path d="M${L + 122} ${y + 2} l-7 9"/></g>`,
  sausage: (y) => `<g>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${L + 22 + i * 26}" cy="${y + 7}" rx="13" ry="7" fill="#A8412C"/><ellipse cx="${L + 22 + i * 26}" cy="${y + 6}" rx="9" ry="4.5" fill="#C4553B"/>`).join('')}</g>`,
  liver: (y) => `<g>${[0, 1, 2].map((i) => `<rect x="${L + 8 + i * 46}" y="${y + 1}" width="42" height="11" rx="5" fill="#6B3B2A"/><rect x="${L + 8 + i * 46}" y="${y + 2}" width="42" height="4" rx="2" fill="#7E4A34"/>`).join('')}</g>`,
  falafel: (y) => `<g>${[0, 1, 2].map((i) => `<circle cx="${L + 34 + i * 40}" cy="${y + 7}" r="14" fill="#7A5230"/><circle cx="${L + 34 + i * 40}" cy="${y + 7}" r="9" fill="#8B6139"/>`).join('')}</g>`,
  cheeseCheddar: (y) => `<path d="M${L - 6} ${y} h${W + 12} v5 q-9 13 -18 2 q-9 -11 -18 3 q-9 13 -18 1 q-9 -12 -18 2 q-9 13 -18 1 q-9 -11 -18 2 q-9 12 -18 -1 v-15 z" fill="#F0B429" opacity=".97"/>`,
  cheeseMozz: (y) => `<path d="M${L - 6} ${y} h${W + 12} v4 q-10 11 -19 1 q-9 -10 -18 3 q-9 12 -18 0 q-9 -11 -18 2 q-9 12 -18 1 q-9 -10 -18 2 v-13 z" fill="#F8EAC0"/>`,
  cheeseRoumy: (y) => `<path d="M${L - 6} ${y} h${W + 12} v5 q-9 11 -18 1 q-9 -10 -18 3 q-9 12 -18 0 q-9 -11 -18 2 q-9 11 -18 1 v-12 z" fill="#EBCB8E"/>`,
  sauceCheese: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#F0B429" stroke-width="7" fill="none" stroke-linecap="round" opacity=".95"/>`,
  sauceSheikh: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#E07B39" stroke-width="6.5" fill="none" stroke-linecap="round"/>`,
  sauceKetchup: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#C0392B" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceMayo: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#F3E3B8" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceTahini: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#D9C08A" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceHarissa: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#D2461F" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceBbq: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#6B3A22" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  lettuce: (y) => `<path d="M${L - 8} ${y + 11} q11 -14 23 -7 q11 7 21 -2 q10 -9 21 0 q11 9 22 0 q11 -9 21 2 q10 11 21 -2 v8 z" fill="#6E9E3F"/>
    <path d="M${L - 8} ${y + 11} q11 -14 23 -7 q11 7 21 -2 q10 -9 21 0 q11 9 22 0 q11 -9 21 2 q10 11 21 -2" fill="none" stroke="#4F7A2A" stroke-width="1"/>`,
  tomato: (y) => `<g>${[0, 1, 2].map((i) => `<circle cx="${L + 26 + i * 48}" cy="${y + 7}" r="12.5" fill="#D2402F"/><circle cx="${L + 26 + i * 48}" cy="${y + 7}" r="8.5" fill="#E4574A"/>`).join('')}</g>`,
  onion: (y) => `<g fill="none" stroke="#A05FA0" stroke-width="3">${[0, 1, 2, 3].map((i) => `<ellipse cx="${L + 20 + i * 36}" cy="${y + 7}" rx="17" ry="6"/>`).join('')}</g>`,
  pickle: (y) => `<g>${[0, 1, 2, 3].map((i) => `<ellipse cx="${L + 18 + i * 38}" cy="${y + 7}" rx="15" ry="6.5" fill="#6E8B3D"/>`).join('')}</g>`,
  jalapeno: (y) => `<g>${[0, 1, 2, 3].map((i) => `<ellipse cx="${L + 26 + i * 34}" cy="${y + 7}" rx="11" ry="5" fill="#4E7B2E"/>`).join('')}</g>`,
  olive: (y) => `<g fill="#2E2A26">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${L + 16 + i * 30}" cy="${y + 7}" r="6"/>`).join('')}</g>`,
  fries: (y) => `<g fill="#EFC15A">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${L + 12 + i * 21}" y="${y}" width="9" height="15" rx="3.5"/>`).join('')}</g>`,
  egg: (y) => `<g><ellipse cx="${CX}" cy="${y + 8}" rx="40" ry="12" fill="#FFFDF4"/><circle cx="${CX}" cy="${y + 8}" r="8" fill="#F2B441"/></g>`
};

function stackSVG(keys, opt) {
  const o = opt || {};
  const list = ['bun'].concat(keys.filter((k) => k && k !== 'bun' && k !== 'bunTop'), ['bunTop']);
  const base = o.base || 196;
  const avail = o.avail || 96;
  const step = Math.min(13, avail / Math.max(1, list.length - 1));
  let out = '';
  for (let i = 0; i < list.length; i++) {
    const y = base - i * step;
    const fn = ART[list[i]] || ART.sauceSheikh;
    const hi = o.hi === i ? ' class="drop"' : '';
    out += `<g${hi}>${fn(y)}</g>`;
  }
  return out;
}

/* ------------------------------------------------------------ helpers */
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
function money(n) { return n + ' ج.م'; }
function fmtTime(iso) {
  try {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return iso; }
}
async function api(pathname, opts) {
  const r = await fetch(pathname, Object.assign({ credentials: 'same-origin', headers: { 'content-type': 'application/json' } }, opts || {}));
  let body = null;
  try { body = await r.json(); } catch (e) { body = null; }
  return { ok: r.ok, status: r.status, body: body || {} };
}
function showOffline(on) { $('#offline').hidden = !on; }

/* ------------------------------------------------------------ real ingredient photos (Pexels, free for commercial use) */
const PHOTOS = {"bun": "data:image/webp;base64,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", "roll": "data:image/webp;base64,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", "sesame": "data:image/webp;base64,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", "patty": "data:image/webp;base64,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", "cheese": "data:image/webp;base64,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", "cheeseSoft": "data:image/webp;base64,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", "lettuce": "data:image/webp;base64,UklGRugeAABXRUJQVlA4INweAABQcgCdASqoAKgAPo02lEglIqIhNjsN0KARiWQAzMim0ayY+T/AHfXhAzkfMOFn/merX+w7tzzR/tz60Xpo/xW+u70D/gLXG4k/nPA/8i+k/13l148+v3UO+dfj3HKyieOH0b7Bf5b/T/N1+t7aHcP9v6B3vZ9+8ELV9yAuEsoDeTP/reT/7C9glUfWKJiIRogFKyJZPkweGTVuwgs3e4XgyF7dqOPob86s2UlhHkm12o7rvMBpCv8xzZKe+rPEmjNgsl2L7c/PcTSqROi2aoIi93+9HpDpOgP8wSWJZa49F3g68fxnKb8St+Nkq282Xc/O2H8PHkLv1wfe4En/J0Hd5CQIJs/vRWdL230kco1M2ksK2zzWKA3ax/A670mWLgFwrQEDy8XxBxC9no2yTr2H9uDgMTVuTStPbSQ1hfJa4PoMQA/sF2WRT5yqrtgxLoJuamXny3ToDxrdLDeolQGgfDqJIbThJ3k8ySlkGSTDbl6xsMq47Waj81S/U2chbY5qR7GacoMIX4fgcfKwWHbpXnlNQSlQPeIpPR+6ngslcvTGHg5lDkWzmVWB1bht11rktiTjJRmPysbyZyDTbkXKO34K3DSx4Vlk4nlTlHEm/TDEt9MHYAwNLAeNr2w6m6j4GNkLD+9sR4gXSr4c9rJMAzaqiHMMSndD+FQwrnF8ZdF5Sdy7PEZsG+m/5fab4QXTxj8u2GBVyqr4za3t97H3b59JQIeW8UiKY4/IS7AFoIGvcVjTrW7JN7JAS1jSv2S0GnvacfpYp7mJy2NImHr9f7Ur+V3k/n7ccpcvk+d6W+brlG46Au71SqcAb+27mVd3TziRCHLuy1q7FmT+7u0LZIUIXr0TQPvJPPhkw/eSwaqAPZ0neEigPcSyzdydhi0/iwMNy9WVKvb8TtxzPEpQ09Rib5+it9xogPjUnReDRdEkUwyZ5aNmXRRBaxZBC7oO98e6hhy5eWDnbkoTujxqcVAAtkho87reoswhaZALiSF6GuBmaSl0Ep+fndP0wRi8ztU0YXxioTTD+k7jDThqMAOC14+AOpFQqKH8FXmYnDWNwzc/hGsm46MCbgEIiBEF09KKyVKz8KbJSy3C+w5UaRf+UB+v+D8foak4werSnuZih6IZRqAYV/7yQM3gnckAkqqRjTj/fo9l8AKPNIBtlz7kMThjmxBgdgMLshCOC3oRtNeVdZMb2FUKKBsARQGDczDt/0MEmQgGAAD+/m0h6a7xF5BK2nmvEdTbqpOHpyKhEzUGeI3DKRzW2tQkj4nAY+Wd39hrCPRjpQ2crzs3u48dItj9iUj0Vktz0vxqe4yNfSzCVh4VR5+2JCiEV952B+wnwdVU4fp9Rtzgda5QRFjnYJP/3sFT/DTXKnthGmf9PppfIJrtLrP+PCPfdZeP4r9Ioj+Wgk7pn5Z9/8mD4C3eFO29kOSPkCTPFoqTqqwPoLxgAQMICxNNzJdGTXIsQhoi+scxjoq3AAZBfmnPFB9Fxfcj45gxKiP8s+7TlVQRj7BW6dtEs6V4zNVmnGSTsNe3NokCmi/jJOkxGAcMFg5IEpODa9UFD0Zdd6JlyrN4WOe6fxRPhfsz1CQyIKZhGSDlUiuG1pGuzqxMcE7fuqux21+8qoQKUitkUfH9nmrOOvuXJadPBU7MN6NQfS8OwgkjsKj+v2mueo00vPhPi8QTA1vxHpj+B5ISHgj5t+LJUue7QrFepTBmSGUso75eDB9T5HszZG/mUlrCX15gGhKCrjbs7VMWxeoe2efwWAtoPJiSF6LpaOemA3zVYhVF9pwPHk1O+1oKXaVpWqNunV/4KvF6PhplRBiMaqsSVkRHrMuN5MSZwlcGfWm7ssM+MkhEk/G3pvww8g9oQROIbTSVJc1uRdFi2M2vKvggZvgRAg6/m1eeCkHYhd+tuKKkUc1Z60kWsTFiQqDiYRs7Pig6Mp3skiwZlEoPU/Vw0aKBQ9PPjH87jyDHk+/aOP/u4g0rr59JmwCpyWfkdF4ajDP57BZmBwy6bpjnfgn4X4e1um+bhjRFJPpyS0dOIY5jtAeGWcu7jFO9Bb5cOBb0abMstqDv+PmytBq2mL0XCKpDOToCTbn/nZcnmG+EkjfawI3jPDFiqXf0+B9joNoGTzhlzYsan7ThtairdIahDxa+XMnC6CyzjU+YbjC68iX6viTmlxjPJAplgb6y90JQ8/HGHMkX8/4wTt1jupmOy5moUpzaWRw4OTLtL1AigDd/50gEqwz5zxicfXGNMf2+WOv2eugQlVOm/W0UpMVTNJ4ErI6BsqAJ9QUQZxkf8i1Sktal0DFBVL4de8+V4JKDEJEwSwh7NpkhRU9XxIAp5YI1rqm0bCgOzr4dD0M+c1xg0lCLOLTU/oMpydtjFK+UNi6AqT5Einv8jEKZfAt2/FbzyJ2d0y3oInCNeRhfyEreeuB7sT76AjmwOCnTRHHVqLXfvC6rhwK7McGvvt8L6fy5+89uWsnwloSRXrjTix2+ckccPNrMT+H4F86pRwFxY4awXC9ZzkDXwwgqcJLWeCpKT710utTyx08UnB8rumtpJLeFafJK2pmCnmlbedXbQo6R0n5/j/3ipeeqLNEb0jyw+VZotZX4b4LSSUtoWuyrPGTKKv2NiucHyK8N1MeptAJsB3eu9dRroxaOBk7SCvmcOuUpjH+7FT/2Gj0DBIr7inEd3Pm86fzaSYinvoT0Cu+VdEf+6WTsDVtc392dvElDl9mMumng5+AgnZ4+sruz70IKMMSTzIVZrR6LIMu4EyFHwmbuTKF3xu7O6BkfHMDygRjBnPyRcyAgz6bbHogLhikbv5dFipBXNkE/5KBLv7O26DJTBgsFNW4KeJSJcwF5KRCeEMjGD678BpeSmVGs877f28xtfryTCrITPxsvhrEmSC3uH9QiOd3q3mHXX91zuvHBAKgkd1IiQzU0MnUsXQOFihfmH/uF1bkA4KFZPJwou1VUB9VqlVULzVeR5thw+JUvagWkywGIZ39Mvv3vqiYC10Sqfe01dhKfrQhDCt7nDPaLWEodvvH2ZMfFo0qOG2Cl84ytPl8dkQybXQILvQ+Uf9g97WmEtVQiQ57qEmVsCCCtsOGdAmr0VS4DXPQts/dBK3YrwavyYFbss9C88OjWHG8G+/AVTEGI8dOzig4YtG6ymjZ4n/jq2FkEPWWOF9Z2ZWfqPPnXe7vZvfBLeD7YKOjkB/PWJhixOnI7ZXoPiVYG43ojSmejfp91Eb6s+8yMc0rxfuNq6GX4WyJONtXmr7cFAiYGVtqPt39Nyiwo0HGfONx+EBOe/pkeZlwU+uko5j4Gn+eqrJTcY7lxtgSGZLFF2W0pQefHYMgm4UIyJv1wSddOGNn3NT17m7UIoKnTFcr9E8czN5B6F3haDaMEnbFBXA15wkFBEXZg0kjF+hj7JVRFZaV6FSbTVC6rG/Di49WkoqyyLryUs1yifknmP/IevQKLrBRmbRjQ+d5LFZUZrBEr3uIz3zUwJmJUKKxsULoOGKdPhvUt8oOWIPInlgP7HzbCCJVxhdIuuY8ADzfB2J78wZGronaYrLSb58vRJ0QML4352JcH+1AduPuULI7KPrX4bA7mgbDvWHOMFuJqK4jsChbItLVqDHgfp+HDWz5xpkchOYmf9ib9iLizSQyZd3f88pJa8jnk7l0NyNi94cNaWVSWJ3BV/wrgi3E6ndgtWtdWOkttAnaq+8BPJlrvcG9U1q5rqrUAdXKBe5QYOe4Q2RgE2RNNDWyEabayxewGWL4xE4Lxcv9A3mAaiRCypn/RUB/c02ORff36B76JvzpWhMkDcoRwl/ye9JC2cpDZhmsZITQUiwKPb0BnwprPxuvHkXBXOsQBij8NoWmmnUjl3ePfO604n8GXYCbBER3NN134xJ0qIbvtHs+s+2mr6QtPqaGKIafz76zbR5mMeTpGPSrJPWlXYFS4cEeGCSiTWkELzNPhM0K+4YbNqF+sXdILQxS1Mr7Kux+8B2ESeFo5kkZAQgtwk9CzhIFsjCWUlwm+KsdvXFQgvZiYnCYyRu9YNEeAYcT5MAL6mmvRLtgXyqASEIYzX2nQk21kVyvuXS93LMjrIJMY7qAYp8vre6uDtVXFsyVLh2Rz0XBKK9kMCjq8/RnrpNdFjtV0uP0Gc+lbV1r0dV7EE28RBYB4lbW2UUzhHiWiTxR3ixQZPBpEFCUZrYtsRR/R28z1f/hLYxFgW+BrecmFW0CoRubu8IfXhCK2VlRUibQHaw9Xa0R7HRz2orACjjxBUtysO9g8TDm6gUI6rvlbvTlqxjgfYi5QFSTje3XS+9bMFQn+cUROLkJIoMcMk9/RVf2EU0jc6wkf9XUNS8xh32gfodaNTQNOSh27Vp4FSXuZ6EAeaCLEJQqvodKEuxZ6WCTmhuRAJntZmJ0g+KGaxYMrYZECAW1QkzhEa4ZqhmLsgvF/yCAiw+9ztyp0EL+ktUqOVZYtOEFWdGnCTx/ZrHdwGhEzFY+ehtZU+k5PYRpsQiChW0RlIbjswMh1N2XCF7jjxGESgxxFUTmR9ewy7XKAek1J9L33HCYw+8fzcngtGMeQ3Zjd/4wZdcPpmp8NK6Qn3v8QzXCzE/zZu7eb9oMBlbaQXus0MrGNpblmNjxUcff+MboEkvCW9SvaJ0rV5Jl9rL24PXVJL7wm+PEPsdYujLZS67y5gLDFvPQB1tgmULkFzLTHc41CPDb67w3hqPy1Oyye6L1n/70GjH6WDjeWmlrMBxGcYgqM2Zw2W/9Sn4l0YVDlMfbP0E+0BjMAvuKg0nkkrEr1l3FC1lv2ZSoaENrlwQLzNh4N49Wbkp6t5P5AsOYcgaTbYpFT00Z/isefz33877jndXJWBf3NBciSJiHvadt5dqTYyepmpTPZ8q+z+De2b/Gd6GlhnkOMRdsAjng9QGhSqZkqs75iPYlMekw78rHPRj3BAyvTWqb+lbVI55FjEBg6JZC/uULqvPsdCVFGzoi2HXtOuSY+v9ummDLIOKK22OlIZyItl0z73MgdG31ziBgCdLyuDCk7cpH72CC9AB5MwRFUSd7+Yat6v43S/euVXKkZMrBjfyIcl9x+hb4D/v45lUsSlJqk8zUf39HEoBlrG8GF0Mbzakh8dKeJB1P0ShyLxoWQFdKOZEIMDIEpAb23bT/pnFyhfvXB0hVBOh4OFrJCPKEqYRRpx27fa71Z+qUImojS8nECIiS0pEuLmCWBXAH6JzK6j+7wb2tPrkF6f2QzShsaNUos7+cZT0dsd+SNW3Y1uRKDdOG/mA7A4mW36uVl3VAZGZ/hTPCEHQa+MmipuJvFJYiHkXiD9HNI7tUH8TkfmIzQTzy3MXT41iqUBfhOzcWBdbh1+aObjXSnVXvaR8R/o+Qj+n6ytT4nSvylxFJqt5T8mMcbHWeO+GMDZLaRm4teFMeA+iOLflAkM0HcKo7GGxgb7m1CTeHBqz9VTHyss5vsXPKiNKSiz4g2d6axGipF6yPT0/qLUASSR/D0CSY5V7VuExAMFQx6IZLEUvi0fZ+KlzPmPV3cxTm07OJyShKhYMRhkkF62pKI5knpLKzrP591K78afH7GbNyfK2ckB5r1UrFoWyJ876kDuzGRlOpP7ly2BHKZFnueXfm8Mw3M97qvu45SsHigl1mr3Yi+R5OMjlLE/tVZPedDHK65G2mP/SQt9q9efyLT6gAPDk79ioNDzm5IsnIhe2crCUkQ8I4VJFYAqCzeM8d2FHN0Dlk3wDdxJh26yO26hyNMduUoltfZ2dKVPLXaQ0K3XTPcn5cJpNLCYm2yl11jec8hht0Zgv1YyZhTijuTyqR2plyr9/OBk85cGGL4YWOqEdbiQKEH9uCqh+jkFjdUjEkZM64WodgZhJ9f1+6KX+m/japxSJKa+TFrwXG7QTxRbEuDEINIFZASnH/Lu0Klr8jWKRVWPjM6xda6uF4FiKczIxyrZW7dPZqtDiLKWb7zRpNkzwPkRmcy/w526FGnhF0G4BkfXiOjLYP2W2l1/1eilwQ1NXxqVsoGhQqIJfc+pTJ6BV2tjT9bQoQBhCFxNVARoBLcTJC+o7c798yo359lqAXEcZd+FHMTAeYSWQFk/sgRmuumwh2A9jEqAGF/iqRwt3LjpRHB5H6BCM4x/d4/O2UF1cjdWQD8sGbozjuypperFvaBxfLP+7RO14Aqwq/gmX3qUFrCspzMzqjea3x33xSSUYAnzR44Yuo0lpBNgtOdVpyY7QagllO865Wq5DsvIqz69WMkNoNRpAgOKJFrD1RhVyzACSBfMLz9qDnN8nNkP2jXflT9DZTI1Kcs1P7fcmx2N9g2K62+w93+4AcKPIw9Wao84yqUEBU7Bvm2f3UlSkF8L8Wl3XFw4FH8syGcuXrOJAfShhQOnjMQBCxrABHICTPJ0ndVU/GjBJ5XIdeu7WiB4V/wDpJ04LxyluqwKmHUowU2T+yUAyei0bzZ0oUaUfkbI2RzMmLEXSLIho9X60XqNqsSLFIHil1xIsn4wpAlUiuE1W7oulsqCznIJVTE6G7X+lhPjhil7l7POUslYfLWr4r2Ys6rsHd2n2mIzI2VJjCQ1yrhtiNKyoOZcqW+jCD/qPS6YFcNatDSeh2GqE10JKIQD69BzsUotDYSc5qjUk0jx6zjkrcgLqR0W77hk5LajsnBQjmaJ4aGRD3XijsNOGb8hh2WB09t5gBGmZzye5v5pBkFw+h1p6xNXcVD0/KcUiPFShb+sbiJVwBFX3b8+eG0ZK/cUDzPfACjNqF2fIaUV8QfVMKP+Ci6VUA/Ld3SIbmL7/kPshjwNNbhbrNeDjvrP9EtR5g8t7UAN3TNlV+I5Qxbm1twoHWjH5ntPYUN0Ai3FDgFnHxB12Ocntc6mVjZ+K4TX46tXkjeuMsL4UKnrQQky3eTc75IzWAtjHvIRJ+H526CRW22F0UvbyJ0KTy44pN8pZGcsoUHM5ES4MmRBGYwEENCDL+KtqQF8QG6tGclTTyJmdCRqVCgyPn2m0L/lirVzttkscCjC9AToZJkMN2lZa2ur3caoV5yGbJQF0vOn51jlFoD+B1K4Zk2ybM7KUb3+wdCsd3bbthjLTRs9pkBD11Q5nTzDTZFkpv9Xn3wF0Oi+Hk8SEST8e3ETT48xS0dzAuKGZ0ZyqGVpDXBJd2LcGj1MlPDH/I2jTU3xuVCv64Ke1n8q7gD6sV0wOBqCKgghHF+r6iKCOLvuvpTAy78HTpfKPZMTtVfH3evfGebZEPWYNC4p04deK2KwTq/Cv1npg1roN/4KERO4AHMIvYHLGQbWE1BzqZIxRjsoXS0xc9OmuYFqaxjrAn19Es+WuCkmFRwlZ7em08pMnxUg49k6ABrArvjz6aGEb6iGQKet7Dl1LJVICGPDcalx6FRUzGpg6vafaxzJN4xcEEnG2VorExK/F54Qfj5E2bWqxO7FJHxGEiKDmTExN2Gj1NlQ//JdlL1MvaPrecdVMqwCRqC05g7bV+KALFojuIZnPGyZiGA87ziFiV62vWyKTUw5hBMObg+oI2cgUXNTBsWbD0Oq0Er5piDpHvwWWhDOmjkRuLBgHzLLOQMdJ91W7Mkg36sG5jn43ZMVqj/GpyT1icXiuCCvs15Utsy8KFoN7WyYoLH3CObpT8gx42o9Dh5qY7GEaes4DO68jT+oh6EY+OIM25d0XvxHHR/eM+Jr4YduxJ1C7lLOn/3SLWmin/EG4vV/rS8Dl5nc2KwYeQPz+BZx1mw3z7Z167vbq9m3RqEqnt8kdY9mspgpI/NzmDLxhCYDyye4Pq/aTvCzptN1o9P1bHXSt6choqctcauX4Ho8xkOkNjZvZSnWhQyhyN5z6L1fJ5vLse1FejGC9+P6bfog4vu2BBuDIpfQhfzl+vLX0IWMk+WfGz+yRIZERBkKIzW8/M/pmNI5jtXZ+ynwae8bZhzrMHihmxjHC3jmfVdsrRo3LFrTpVaUPGe6WJ6UfpCKC9pppq+zUo/BGLannvD0RF9ilJQdCGa4KYlrgdvgYoeaKEtAsVplZh0iwAx8TeduDRTJg+StsHyYAM/9AY0A4cjUUnlN76/A1FO39M6wDQ8gSnofmgedGHJieqBQbcr2W0G6ohWOLIIxEUo9WNrvQ4E0+qLzrtzrXIdtvatuwChFePcuMMu5k/G1V97up3WusuX0OoLHx+q960ZufwEqCp79UNo/To8oRGYS4ViEYnIZU5S2r/w3Q3vG6K/vJB5m9lJGpi1EBunEMq6kpa5l6SW4QdSdI8MPDVneVrLlRBJsVBRW7GP1lhJAPES3CkQs3OjNdDj6aDyxYjswOeLT0Cf9ZkiKkPfnAIBH+dsKT8Y1lxlKNYxidqmpNbkyBiNS1uno285Is2dVfj0nrfikBdpWXybz9Ju01gRQzV1qfoV15Z+DSQPVw+RleVxgWoGTbUT1+G2+7pHaCk67GNvg8O/EIUKivpFVznoWrjb+WUY07O1x07M27Jc1iympXEUWKDATTp6aop5LGt82S1fTqcQIuXG/5LeqTQXz6OVEFolzJRSgQ7d00d2wGVu4hF0xTZjxfBaPaVR8Gj6p+h3ok104GOKWy0WOEbBdfvyJZdwpK1R3V+lckEtrt9FAOVFYtwXHXLoDoy/vVPC/YdRoyGM0rWVdFMbCPpgN0jzoNzNmEpDudZLA2viaxtx9l0mlSFIplr7dNO+M2mWBNerF+h8v9p9UVwrUUtXRptLXPBlx8wAk0YHkqP7JN0spXIWuU/JLUKGWBfFQl+IAzcAf7X0TQr/mZhIoZ6uIJMSnlPgOlEZG3/Sp9zO0xWYT3FrG9kMdBy264fFnpmTrOUX734bIxxTvKt/2Vcvqyy9Ts8hLgriat4WJyt6KF/6fCeUUnPPZCc+F4WpsVKDWY68iVpvSyhx63HcC2qDbzt8/jJA5ZMaUb0rTQI7kvB3i81y2vWccpXFwxPhzmH/OMzUr/d2SPCiprjvMGA01T+Jv5BOIWGa9me+g6LE3e+gBv+iHG7iB2viRXh+9NSuRUgYaW32zJOzvg5TM74zUTKCVdTWbypr5vQpNL/KfMAP7BkYVFsBYct44j3MeInzEOY299lp54exo8v6ahaMLxgj6w2XdCaWTD8KjMA9JZYOr+s6ocGUKF8Qh1Ut7oSuLg68AAkRjX8wwq/n5fP9YoN95OuIJ/ZbxX7NT2hTVXnZuF2sPEVKr0fnq5Kc+GlGO4nvaztMSJzm5PicKIne0VUl4rO+dwUzS6B/OOPijhSc+fJbJXfPuO2Q+koGV6ITspVZAR6hjmRi7QUryep/9hZVt5GAwLkbcQGSNlgjNxYK4Kzvh6gJvM8YlsoG3tK8/Ge9i2c+1ParcyhbCD41sqlsv90EwRNEsH1JlRcWiVD6QKiTjrkmi9N7nRn9vtE3N0KU9smijGlTjdjRvAoGXeYpbD3rY4Jffv/P7vBJIw383p1MofC8GhcXICBeck1ecNFW+CAbcsQi9qQAdOkqq5wiO/G43nN3eDsNN9VZwo3Tf92/abplq/sIQvuj3PdS3jicmk0ReEWsw4xmFnaX+Sp+GfcXIBeNaZyrVKBkitmXZYOe1p1M0BcwqTz8bs8XDqcdSiEmY1VUJFSmCffSfiI4KhIJ8DHamay7/AybrDcaF1VnAHguy/MUGcSxerk9cML3hj1DqbiL4XuK94+kNOpYn+3nkDs59rrgEmpUxwPh3YKTvyBA6pEtJlIZHMcFCZ+oS5CMCH128K+qTZVL1XaFGC5JovhIMbcJsqKm8l58nPfjgmdEGGwcwew6HnXKOve0CXBBq64KoMkxpnNf2iri0qPaxGdZh4cZ/SslCgmLTWL5yXF0cj4UBeby3HXjcip0mEYfJThZMl/ali5994tFldfb+aD2qxwmcR/pZYy5vIrXhqk5FmwPbCk8DIVhH9umf60djnwAHgfnM1qyuf71z8d6kMFRwEbyXeoqBmkvJgI85qCwp8b+Opr4nY4Vlgl4vMi66xrrb6amyUMvHiNS3MGwlKPbcyxPX9deembntuBnFw1wFjPjjYloJWhCF2hmnW9pzwiG6XptJoZGNFTbnYiTKH/ih5A7Im+tnQTt+7pg5t5pqHUSY+B2Bk9ysjX7yN6UzNixZAn11tLNemoA6JCECxEKWe+VV/CjjPlv37NNVN51JYRYBDLWvdG++76Mrl5SKFh3BituieA3Rsvqju8MAeQF1aT54Acy4+JOcXMpr2XfoyVg0Jx8VRO/NPjfT1eHgoz4alCyvRmRpGd+T4d7T1EqTGo1AFLaPCfK1GgVemsGFupcAAQx5woqXP0qtv/iaRhD6YRHL1DrREoR5ebKfo6EXQY1itbzOQIbn09+kxBaPLWlTzAhpIi8lAbZfuxgT/HyaDXfRIMDyIQ2se3DyzFksdfRdCHRbG3C6/BimWDu/8vixfriTGcs4vpITyZx9V+dJC8B8FZY0k4cAD4xAUTXke5qDDDvl65ViMGBigMwTwAK9kGj5pBN9OFulyxSs+2jspnbCHNQFgOgVnNEJL3WKMAcpG0lgANzJ25EMvAA", "pickle": "data:image/webp;base64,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", "tomato": "data:image/webp;base64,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", "ketchup": "data:image/webp;base64,UklGRsIYAABXRUJQVlA4ILYYAABwYQCdASqoAKgAPp08l0iloyIhMtSNGLATiWUAxF8A3GuIcnPBbzLbxHnZvPj6YfUl7So4dfrfA/ys8ffQqxJ9oWov4J52+yvgHfsu4GgE6xvVQ8SdBP/X8b/7N/1PYS/p/+o5jt1mx4KBEm+TVWrv/leYtaIHN49TAWuvS0084n47N3nOCGG5Y+ki1/01UEj65ZO79PeSM4dXpcBYITmWYrbs4bE5GS/j2776K+/d/bKovLvXQQaVuCXUL57Mh/iduAmDx6lUqAdEXHaduBvT2apt2BbnjpXDy5JKT4ZjW+Pn0FunEzK0CT5ozSXehiMPjH5fqy++9TDXMx5qpRAeSLphaH4Uoshhsm4+0TFSYmsKUn3ySrGjbQjq7hUwCgp1WITOZ39g5f0rt9GhxJGEXOrwB6FZq3QXbM/cgcQgCAysaByZQc9Am/CgpBFADf1tR8Fgw2geDa6TwGJCkKrFVRTGGPBkBg4d5SC3mJqyLWsJXWztlRdsS+KQXaH/rCfRD7kW62FGI21XD9UmgZ4Va2OXKFOMrzHS+mpF8bqDnwr23SQL61ahoBK9qOlIUAJ5M5eRFOznj8G9ordYQBu0m6uZ2/yAiNRU7Tz5G/i5VYFHprE7FRHo8dpGqmqxzmyxJhzPeY/3DjIPkpGON7lyfmTmZBpFtdmrLYmuELuGpflGakMATudm0Oa/0UkBidfRd8JAuK/6W4F+m4yQcv1zZfm7MavYXcfF3A1k+T4wvlqOnh4DapP6GcT6lZtf7ZoSsU5e9fbh9dw/l4soEUk9IWp63wxWLJ67tpHn54kYkSFw62TondIsjdZnZpjvvm2bbjiyU0TL7yY5/n4CD4kQlOd7yA7Y9jA3rrFI8rSQuw9szd07I+ghS9bvDRtNY1aEUkiNgMcch7wY6S/lQcgF8x9UbiK0xTT9LSew7taGIVmGfoaq10T+caQsl1P6f3UoUFTgndmuF+RCcUjU+zvsIzNI/DTZLHZZ3nfFJCTViBdBXu2n91Eo5mIB+tGzlLv85IjS0gsZ1HZYfeHkcnSKPvtHwAD+9Ffb3MaNwQB8RnvGagQQLZjweqKHopQvMoNFN/R27igkviimdkv+k3Vh8n52oLaAmZ3KnSHYcq3lFmBM5udOkp2pyawmR8uAxv9wgsSpaRJ2Mq9KS02h9Nh7UAfXLBSdeAOC8wWPNrb7mk+hZRj2tcwxY4zjA8ybM0d3L09/6WZnfCIGpZmtwZQ0rM9S/y+oRZfsxnxJrsLJr21E2hqXODPiZSWszJaaWqkvmu1rH1Te1dDX6LJpNnfFe3rJ7wc6aJ81+OwsvfaoXjvKjU1qiGd2YV9In8k8qoysVUpnsw4A+W0nDmKwLNGWdEyUXko/M7BLmI1Od+qhSFJRmVs6LOUU9uPqmnr4ZcouR/+VgHtgSEk4VwEwnv2ckz9rjDGc056rd00auwuKRqE5uOtrY29ig1WZwstsNmUyLTlTuHF2Dqq9c7n1PwivnSYWMI9h/F1WZR6k2iaKIoNIszXsZ9p+PPuX1ErjJed85V84P2lE0gUSsOqOK8N1OX+FRIDryqWUOo6WEnh25sE9qM+7QYdSo+2p2/lOh8WpfeXq4r6P5StCVQ9PDq2kuHR0QbC25EHZeCsWB9g4EX/qcKu01sziQONQ0ZvF9wBfYvXo6vpOlWZZLTwZPnEYJa7bsabGknt0DxrHwHJU9zlvhkwGhV6Tho9rkSbOgYK+GBqnLfYaC4eERvaCZhP6Uzx8YvimX/6KY+a5EbiYBP8BMbjzamYjNaVJbSIiPWwO/lm3Ktp1n6U7Lr6fJ4wIayhF8NQNkI9AB82CDbnxALqlHWgu71Wt4bIWLZHPaxA+2ba3nMT2HBmE7OPamsaEjIVLNevNFT0mhbdoekPvHwwMgtLaIoF/BG3JWNDG+I+ac77EnAabyBsoLp2OgrTR5FdUPy4AMo8mDw13H4M1bMPcVmzSFytEmRlXXrR9ompKv6sZa0MoHHHcDuHDsfdkz/Q92vnNGUVf3OivqHgcymGzFGOXxVIjGpAqpzRVCBKADSxhO9yc6EXDkYdT0HATerKmhVDW8KMO6skvB7cas2rSa+o29xUuLStFP5dSPPdFP0OGqr6X9XqI4h7k7rrYcgXeR7AQr7JafT9DK391NZmVsgRGwTRK0mGeneqwGy6da91nBP2zmCbUU3gxjdda+b0sNtZWYYWKFLoZOZH1Z1NCczW74j6JcGaTcTLJfIxTFMa74br7vAMIAlL/S+5lxrb+BD8ay8Gc3Vjr2sHQtjXh/UJf6XLQrRh5jOgMz5GRwPLZAn5bPbAaEFYt1j6ky386EKh+AzkuzEyliXq6CWVzS1P/tTkPdoKONr5GU1lrq4mVaHjkae+1gvgRhmkARioLLc8JCdQ8WdjtyJQfLY6kRUnt0Ktbawb+/WsGyB+klASihxwAxEXqQjhv7tpsF65b1NdgbWfJJDS10lWIeynmYVCPNrlGYIglXMZRfTkOABDAMSVQcjTLINaYs6CBhlbI71lTSisceYRK5o7d0VZteFZnot8KqSexydygdRrr/nulkK9m4oydnha05QyZLGOrQ4WMc2O4uk7998xnIcIDiI2O2e+YAcq8Oypssn0Wa8x4XgtuYA6T9HOsA/613hbfvYqPnKopO+MZxME1Cv7Zc1gruy8UkNUoWSeDJyTI4+QpS12PxnK5UXjh3fWgbVE5LBsQtlvpJKekGQDisMHlcK9xi/njoAVbwmvhsCc5diK7t3VBrA610YrJNKMS6clHeK3vpUut0efb+g+lu+zr9gYz8bkfNwv/a4iTzyOYoKfjyDtdQWsojeXeX3W7jIUo3d1g9717DcYIz3vLuTfOKZLhbzspNltjwzgC3NAnxyYVKJ/ZcnaBKV+yoJbUX9pERBuyWwl5ONEfHFehWKcMTu1R4MdAj59XArUby5qUfwIbT0oWEulqPVbehIBTNIOc3d6SZQw9y88y6zFOZ4YWPua+fuNjLKx6QbV854wWu0tZozvwoflKmaiRDw+inrwMwnaB0gGstADxrRYNGHTFj3dE4zbwHsp2WS4TYf68tBkgGjwWs497R7SYdJitTmrt461SipPRYJZM7WjhKfVAE1C4jmdbYEndxK4usykrbmMsS7xAiC8d7HGhpZvKYpkV+kJJ+1Hj1Z7Y3SYt8L/TIr3VTOOglc5v0s32+zB/zCZZEYo+hnp1ejGx81Fql/cdoCuutP+5bcWkoawD9X55R7Qd3jZwh4zIK0J2ljSrUK4nvgQlLOu+rqq9waeq2M++gto+b/KmitUlC7juNwh6+myYQmciCyDHN57HWHhChzNAIhN4CSNiwCbTQPWvB55XzI3tnNK4YYSoHYclN4GOG0N3JnFZCBBGEEuXtGBNwUu2kgFulg5dz1gmEyrey3JFb6s1XEP122DL+aGsv0f+2U/Bx0jZksGTzuxlAHMI2Z5c843Q1qeEVfLJNpFalUY8R/O7CqEul5QniZjEp7D3QqNWuln6+OePyJx4rWdXNuFpXfA7LkbO/JjOB3QH+74ajaTzYa1QfiR5vDpWETIyvMpSdotvQPzItbxwGkngUTVGGE/YKaz60/MyIqa0HRKQHoxs3LowOWPGw4ihLkZQRzEbByJXypblo8SyoSyw40WhdEm6J/E2VzvIHdhnwOvUGtnAtnvZ3WX+D7zEKhiA2mfO7R7UUELxZ/sQNh6j7jF6c7tKvJIhe1FBHIIhYjw21/glEkDvAQsDJeuZwmIGqkDiQKQPZguJqaHQV5dtjZg9KJFhoFMMNbmqwgckNPKclJRi0pGOnZsqBlBpzkkGFRM//jBE8oQMG5mAJxbNsUDtLluStaWhqksl72WorOT6rjUOd5uktBXITOhwQmju7epUKnCNL/skRYfxXL3Ua8G8uVKQlncRJ5OD4Jl+MBkDVwnF/Ww9Rx1cF2BPG/24EWSUgt4tFl04zB/yp2sQ73v5qvGLpSQ6HuqXWXqc6oV5754NzBwEdssmyviN4TRI86FiaxROKTjWVZd0eIxRk2FsOpwGypYFC5wILKd21ZUxGp7bGNue0r5Aj2Pho3UYOJGHbCNomGB3iQGUzamjdwEUsnf/aP+Bbst3ZcPdQSGt+qmt6JjB0qFTg2rpsHi1K+sbqfeJngztEI1GVmhAE/3mu+zcrItcH9R1ki1K44PlaFZy79H0DO8NjMoUKxqz0NGuhbRmLPl93ZrJgCsE27NLjUql+1XFDx9j5L8TFCro/vjBPWB4Y5KUY8uxSQChxOxuXMNo0HoIIpboexswlIQ1J/viI3MImC+XsG2bD9GHK6rXss2AX3jwOmXB+vCkPnJUfH+F3lr8S3VpXeQqk5jpP1r+kgI6GNyYIirogZUkWJy8cAHmf2sBS7ziZoOzTqRB7Kn76rypHsF+LPawZOqm/4aLubWNL68sn5vN1Xc7f+LtIlCx5OmHlb5NM3RHGxWvG+W+Z7a2VZs6PnyazA2y9nSPBMoq0Rt5K4pHytqX9xQ+cfI3KFS5xoYT7TQvy+3BoK5ruY5iDpWVX3tYfzoBY8fQXQdrsykAB4X/yYlJcT5PaspQ3j+K2tWoIZZoZG8PUAJi6qEI4rZW1K7coMkbzRejpvl5TV9l3h5nSZf4wfPfWx8OFGCsr4LxqtzFTz3Wpwvrrzoo0CYV1FQSxquFwxS2rNqYKlgLymrJ7qqoK+nqXEyExLckV7zhrL364T0ZdBqGaKQW3nvyc5myB8HkP0JwLUyA1w5WsLwV54KNe6uP4vwoykQvDvYmVxDNbq3TpHtyYfBaR1GF8cGDs2ggz400Q8jPpEEMo0pzUqqT0HSBYhFq/aO0T/Ynodtvvjrvx8VIjK8/OwlxdTVGUEWeybrpELW2Tc0N39mcwDoVe/kFJKkESppFsV1mOiOxmZ2b8kHeQQeqbjnImIHLh7JKNA9vBo/qJtou1niFH2EKXI9401XMemUYjdFw/EgEvpqFLmk9XQAySudGBdQ4u+cZoLJLr0UQcGGyuxL6lDqiDCvKl0WDG0oLZZEHxxVMf2k9ffmrHkRORLK/aJtkpXI09v4U5wZncz4lXvTWAkSIb7D+Ku6WYZCy1jDb6SNJvPB75K3BjcPO7RqxOFm86avgMXMa2R5NBdx99uMaWcrHZqOvVWEOBPEnD7qntncIeTCSub7mZ/ELcM1sXkUxC13xIGeuLE1POp4C1P7ZsAC7K0bUBRWRAFEh907g3JJ0lYmTty28Xgz4YA1ojop6FqGVjDMCuAtA7oSbWFFwhq4q4Wxqthl4RqxQpVLF8l9M9x+EGjLfhMYhrEFOK9kMR2KpLXtOb27g0cadzZ0nhxZUH/0bcA4A3FePUWEG6dStPMzg0JTFyZZ6gY5UgxuS9xvw+sMW+SzhdEh/Emugv3wLrQUw95I0zoRNg+T5XWP0Lmddr3FMBxdwlzFqHYzzXG8gOm/7x9ybQQ1jNKw1YP3+KKuANkTIc4KdWv79NdS+dpgtqPZH+We2DwN5yc640ABODfwIbDHo7E17WSu3H8xeAM3vU08h0eq2EpAimAw/v3ccrP0DyoU2kMNH6Naue+k15BoA4r6BGUfYQ+6ZwO2ElF6AUTlIkzbujOb8JpDfE5st2K8cQd5W2syreN5XWtB8bqAaJLQgFQ3H7eF0IGa/Dd9AogKyjm4UZuFHFw9ZranC6P9fwlOFSEuYz6LrNyL4pRJwal0aKlK2oATF4LyeFtENKqdQIYJlNXJsypTPvznhOgwJKlhKgCpJhxhpAswVYbYwZ+5zxxIJFbp2FYU3Z5I405m67aDBFT8iGUtU1LVtUsYFsrCJ26ZVFLYiM5mwKAcXaQlIzx4hQWGj8/8FUf0sKn6x2dI0nBvXTuiTJJlPKahR/ayXos+0mFlO8JMtoM6tjDpw5hl0Xuw3L127ewlae6qw8Tlgwm6CKwdvQjyt4BFwYPkKVjRQVOh2IYOU6hrOJLajYS/vFsU6Bu8yM78M6JoHswuUM8qx0T5qYJnT/XQqFmeOYFa1qYon5BLa5y3MFjmIMNxwBlFeNs/6MkZBNwJTSnLkaXEU8LJIPDToe3CetIHRlYBxtGc55MoKouIARHfbXx+tpAoo3Topy6lbE3+PK+dZDGCvmGGC5ePQqvgYbRFyUs3BbfZhjAe91RULc6QPZf/nvU/6SVBkSD3gBHRfpPUGpoeQdkNqWjsLwDR7nZPwltv9bp08e5mSwh00EPf+u2MtRRxVbm+7+f+JQGBJ+9cVg0YZce1jvhab0C/UTiXgxiDcwFDGGvipPMoPaXLm2lT/yjIdnp4zxPoHkUBr2BrWmu3hWDHjajYWvtAOBbe/4BcfXvA2jy8LX3GsxdIbT6TECBhUO8Cg31KA4bAXHZpo8sL/zRsPzHXD3MyUGNyGOjoW/6gSs77Dtj3aLc6hgCvDGNRJ04vzwIUCxXPbVSfeyncnAVS4PZ3lUUEEggFtUmkaHnQQB3S1BSNME7rvZ8kJ5QMzgYR44fYZBOp8l7umahkoODfuHRsP0Vn0wB8tQzDuO5bXEnzpZfklY2lsCbx1GROpPeyRsAmlLD22JcajcjPu3AnXnW6xhwGB64/QgTlAvC6/dVntpbzcEn+hpUIfcbAuOES6S68YhMr6jtynk67ANjLnkdfoN590awp8uiR79zKNnytqnLOqFDCsMiTMxZ16SKvVxUKeCdp6r1rgEkZSjBKwvrG7651PpTFZGhju8rbe16YMo9I2CQffuw7HF2P4QWNbiPQoNs1IfZgVPuf9gf8ricwPL4nog+IQjLMPK8VkkV+W1uqazNDxIRXYv+9Z5izBL4YoVA0TpCpmHlaOmvwN3BWGwDLz20Qvt/WGHkBCBiRYlrn74ex9qLiUtbdY2+0X5/3tTFxvxkGKO7mlfrKxz24L4pziKdgH8HmT5rXceS5BlCs9nirB5tRyj1SRjUt9mz8rkEFRabejYembTeTH+tVq86GmGp6W9S5TBAy4yRU1OU77n81qYx3CcynssxmXRWUsorpMbsxqHEWQxMCH0s7o1IpjTj+G0FFvw88h4/8tAJfQJk0hWKkk8pRLKaBdW6p6uOVokKW1iT6/IeD55SVvgotFYdLiVnNvDYHoPIKCXQC6vIglRwwrQa87RjWOp2GUIckEChsWTUgXt7zPBlcJzVMn8I+u3mjJgV08a4MhqvW5+nW4AtbW4Qm05I/HMNpSTF+sATspiX+bSWhJH0YYB6ebEVC3LnxmlA5PIgCJg/tXYCIUyJ+LXzxcV1yDohZSZqRNbVzuP22XpnMWcwZtJ5rO3+B2PGQYzcAfCnLDxFXf0tn19S1ETjUNDhK4Jpw8Ii+vRLsofZe6+R7iVcyDRIj9hmM2jektItkRzu3GmKFEObEW39ntR0r7NYC0vHjsDR4aloO1p/4LRfnsnYXgDiE96aduotTTk55leczwtEAG8qJNTc/iTIqE/vSafuP1HXO8FmyfwaG/J5K7qDOVSo03AVbdiu1u8Ol+204WPAwzJUH/5b+8VMJ5rS+qNcKpRJi9Gli/GDQGj9qr5POB5Ys3mP792aJuWWKJzFo/tajzndkph8AtB/9AdXjXp3Jkg1wPWt3KOJtUdno2+4CYTK9QMhjXrmzIdY1ALlKmtTTs5kfbygazrW7WzfMXuwrchcH8rsWxD28JOE71yH9fxZjrPG0Y32Y4wuYnIlFmWa7QpuCcvJEgM7zce+5yYl2wfS+MtA4/wYz4+eiuyqLJ7KgfzwnRyZKBSIobFVYTLZRkc6P/NSPdWKWV4r9+wHbDG9OCbvys6iW79PPbHgt9SYlRa6bSyTy8g+fJZIWsGNkxqTWSiRkmBcsntHXR3//4hY9iv/rYAw8eQ7QgVcxGdGrPxV1l9UH45RZEUTzlhVSYpCNjbgszlY3e6OQzD0ucHNmZMS57aGU04UQmX0UTqhx06Wm+isoQ4JDsQ8vms5CX4lxz4YLJKiuX6v+Q72WNbmNXTaNdsjrVdMW/CLWow1tjt6nuZbhEANKHyybZM4kScW20lUOjhY3v29AAOCqGurrluPFCuPDSN58xVTN3nZyiUQtWFuef8xWfhTil57ES/YlDhC2YtmxnslcbqOU3s36xrAyXfyqbtSAjER1sIuGLFgzwLN/oQ1s15Cs68ZGWNHKc0ox/FWqqzPpd6ngs3+ApSdsErHZi71WhlQyKZjmlh1VTWFQcZxC96i+pSoCZ5jpIEvTyAfdw2/7OrepZQdgS8z6/VpaWm2GemtlAIkqUNk9lrGB9SwQQudbTATuPq6M1yroPtk6Q7d4u2FAdstIabsCJy/rG0YhbE7AtAHWho2B0jzvItWbq57wC9/y2LTUkrgVCdIOJNcU8TMz/ptI8IGcsbth1tqSdhGllPYNHbdmymIBzulDo23n/bBT12W58r5MA4ukwiPadEdGTj3po0ctT88QdSdABOZAAAA=="};
const PHOTO_BY_ITEM = { brioche:'bun', samoon:'roll', beef:'patty', patty_extra:'patty', cheddar:'cheese', roumy:'cheese', mozz:'cheeseSoft', lettuce:'lettuce', tomato:'tomato', pickles:'pickle', ketchup:'ketchup' };
function photoFor(itemId){ const k = PHOTO_BY_ITEM[itemId]; return k ? PHOTOS[k] : null; }

/* ------------------------------------------------------------ build view */
function artFor(groupId, itemId) {
  const g = state.menu.build.find((x) => x.id === groupId);
  const it = g && g.items.find((x) => x.id === itemId);
  return it ? it.art : null;
}

function buildPrice() {
  let total = 0;
  for (const g of state.menu.build) {
    const v = state.sel[g.id];
    const ids = g.multi ? (v || []) : (v ? [v] : []);
    for (const id of ids) {
      const it = g.items.find((x) => x.id === id);
      if (it) total += it.price;
    }
  }
  return total;
}
function buildLayers() {
  const layers = [];
  for (const g of state.menu.build) {
    const v = state.sel[g.id];
    const ids = g.multi ? (v || []) : (v ? [v] : []);
    for (const id of ids) { const a = artFor(g.id, id); if (a) layers.push(a); }
  }
  return layers;
}
function buildLabel() {
  const parts = [];
  for (const g of state.menu.build) {
    const v = state.sel[g.id];
    const ids = g.multi ? (v || []) : (v ? [v] : []);
    for (const id of ids) {
      const it = g.items.find((x) => x.id === id);
      if (it) parts.push(it.name);
    }
  }
  return parts.length ? parts.join(' + ') : 'ساندوتش فاضي';
}

let lastLayerKey = '';
let shownPrice = 0;
let tickRaf = 0;
function tickPrice(to) {
  const el = $('#livePrice');
  const from = shownPrice;
  if (from === to) { el.textContent = to; return; }
  shownPrice = to;
  if (tickRaf) cancelAnimationFrame(tickRaf);
  const t0 = performance.now();
  const dur = 320;
  el.classList.remove('ticking');
  void el.offsetWidth;
  el.classList.add('ticking');
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (k < 1) tickRaf = requestAnimationFrame(step);
    else { el.textContent = to; tickRaf = 0; }
  };
  tickRaf = requestAnimationFrame(step);
}
function pulsePrice(delta) {
  const pill = document.querySelector('.pricepill');
  if (!pill) return;
  pill.classList.remove('bump');
  void pill.offsetWidth;
  pill.classList.add('bump');
  if (delta > 0) {
    const chip = document.createElement('span');
    chip.className = 'delta';
    chip.textContent = '+' + delta;
    pill.appendChild(chip);
    setTimeout(() => chip.remove(), 800);
  }
}
function paintStage() {
  const layers = buildLayers();
  const key = layers.join(',');
  const count = layers.length + 2;
  const stack = $('#stack');
  const step = Math.min(13, 96 / Math.max(1, count - 1));
  const added = key !== lastLayerKey && key.length > lastLayerKey.length;
  stack.innerHTML = stackSVG(layers, { hi: added ? count - 2 : -1 });
  if (added) {
    stack.style.setProperty('--settle', step + 'px');
    stack.classList.remove('settle');
    void stack.getBoundingClientRect();
    stack.classList.add('settle');
    const stage = document.querySelector('.stage');
    stage.classList.remove('hit');
    void stage.offsetWidth;
    stage.classList.add('hit');
  }
  lastLayerKey = key;
  const price = buildPrice();
  const prev = shownPrice;
  tickPrice(price);
  if (added && price > prev) pulsePrice(price - prev);
  $('#buildTotal').textContent = money(buildPrice());
  const hasProtein = Boolean(state.sel.protein);
  const hint = !state.sel.bread ? 'ابدأ بالعيش' : (!hasProtein ? 'اختار الحشو' : (layers.length < 3 ? 'زوّد جبنة وخضار' : 'شكله جامد'));
  $('#stageHint').textContent = hint;
  $('#addBuild').disabled = !(state.sel.bread && hasProtein);
}

let groupsPainted = 0;
function renderGroups() {
  const box = $('#groups');
  box.innerHTML = '';
  const stagger = groupsPainted < 1;
  for (const g of state.menu.build) {
    const sec = el(`<div class="grp"><div class="grphead"><h3>${g.title}</h3><span>${g.hint || ''}</span></div><div class="row"></div></div>`);
    const row = sec.querySelector('.row');
    g.items.forEach((it, idx) => {
      const on = g.multi ? (state.sel[g.id] || []).includes(it.id) : state.sel[g.id] === it.id;
      const ph = photoFor(it.id);
      const b = el(`<button class="ing${on ? ' on' : ''}" data-g="${g.id}" data-i="${it.id}" style="--i:${idx}">
        ${ph ? `<img class="ingph" src="${ph}" alt="" loading="lazy" decoding="async">` : '<div class="ingph ph"></div>'}
        <span><b>${it.name}</b>${it.note ? `<small>${it.note}</small>` : ''}</span>
        <u>${it.price === 0 ? 'مجانًا' : '+' + it.price}</u></button>`);
      if (stagger) b.classList.add('in');
      row.appendChild(b);
    });
    box.appendChild(sec);
  }
  groupsPainted += 1;
}

function toggleIng(gid, iid) {
  const g = state.menu.build.find((x) => x.id === gid);
  if (!g) return;
  if (g.multi) {
    const cur = state.sel[gid] || [];
    const i = cur.indexOf(iid);
    if (i >= 0) cur.splice(i, 1); else cur.push(iid);
    state.sel[gid] = cur;
  } else {
    state.sel[gid] = state.sel[gid] === iid ? null : iid;
  }
  renderGroups();
  paintStage();
}

/* ------------------------------------------------------------ menu view */
const SIDE_ART = {
  r_fries: `<svg viewBox="0 0 100 100"><g fill="#EFC15A"><rect x="34" y="22" width="7" height="34" rx="3"/><rect x="44" y="14" width="7" height="42" rx="3"/><rect x="54" y="20" width="7" height="36" rx="3"/><rect x="63" y="26" width="7" height="30" rx="3"/></g><path d="M29 48h42l-5 34a4 4 0 0 1-4 3H38a4 4 0 0 1-4-3z" fill="#C0392B"/><text x="50" y="71" text-anchor="middle" font-size="7" font-weight="800" fill="#FFF3D8" font-family="system-ui,sans-serif">EL SHEIKH</text></svg>`,
  r_cola: `<svg viewBox="0 0 100 100"><rect x="30" y="22" width="40" height="9" rx="3.5" fill="#C0392B"/><path d="M33 29h34l-6 50a5 5 0 0 1-5 4H44a5 5 0 0 1-5-4z" fill="#FFFBF0" stroke="#E7D6B3"/><rect x="44" y="8" width="6" height="20" rx="3" fill="#E8B04B" transform="rotate(12 47 18)"/><text x="50" y="56" text-anchor="middle" font-size="6.6" font-weight="800" fill="#C0392B" font-family="system-ui,sans-serif">EL SHEIKH</text></svg>`,
  r_water: `<svg viewBox="0 0 100 100"><rect x="41" y="10" width="18" height="11" rx="3" fill="#4A8FBF"/><path d="M38 21h24v51a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" fill="#DCEFFA" stroke="#9CC7E0"/><rect x="38" y="42" width="24" height="17" fill="#C0392B"/><text x="50" y="54" text-anchor="middle" font-size="6" font-weight="800" fill="#FFF3D8" font-family="system-ui,sans-serif">EL SHEIKH</text></svg>`
};

function renderMenu() {
  const box = $('#menuList');
  box.innerHTML = '';
  for (const it of state.menu.ready) {
    const thumb = it.layers && it.layers.length
      ? `<svg viewBox="82 86 176 146">${stackSVG(it.layers, {})}</svg>`
      : (SIDE_ART[it.id] || `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="#E8B04B" opacity=".35"/></svg>`);
    box.appendChild(el(`<div class="mcard">
      <div class="mthumb">${thumb}</div>
      <div class="minfo"><b>${it.name}${it.badge ? `<span class="badgeline">${it.badge}</span>` : ''}</b><p>${it.desc}</p></div>
      <div class="mprice"><span>${it.price}</span><button class="add" data-ready="${it.id}" aria-label="أضف ${it.name}">+</button></div>
    </div>`));
  }
}

/* ------------------------------------------------------------ combos */
function renderCombos() {
  const box = $('#combos');
  if (!box || !state.menu.combos) return;
  box.innerHTML = '';
  for (const c of state.menu.combos) {
    const save = c.was - c.price;
    const node = el(`<button class="combo" data-combo="${c.id}">
      <span class="cthumbs">${(c.items || []).slice(0, 3).map((id) => {
        const it = state.menu.ready.find((x) => x.id === id);
        return it && it.layers && it.layers.length ? `<svg viewBox="82 96 176 126">${stackSVG(it.layers, {})}</svg>` : (SIDE_ART[id] || '');
      }).join('')}</span>
      <b>${c.name}</b>
      <small>${c.desc}</small>
      <span class="cprice"><b>${c.price}</b><s>${c.was}</s><i>وفّر ${save}</i></span>
    </button>`);
    box.appendChild(node);
  }
}

/* ------------------------------------------------------------ cart */
function cartTotals() {
  const subtotal = state.cart.reduce((s, l) => s + l.price * l.qty, 0);
  return { subtotal, count: state.cart.reduce((s, l) => s + l.qty, 0) };
}
function saveCart() { try { localStorage.setItem('es_cart', JSON.stringify(state.cart)); } catch (e) {} }
function loadCart() { try { const c = JSON.parse(localStorage.getItem('es_cart') || '[]'); if (Array.isArray(c)) state.cart = c; } catch (e) {} }

let lastBadge = 0;
function paintCart() {
  const { count } = cartTotals();
  const badge = $('#cartCount');
  badge.textContent = count;
  badge.hidden = count === 0;
  if (count !== lastBadge) {
    badge.classList.remove('pop');
    void badge.offsetWidth;
    badge.classList.add('pop');
    lastBadge = count;
  }
  const box = $('#cartItems');
  if (!state.cart.length) {
    box.innerHTML = '<p class="empty">السلة فاضية لسه</p>';
  } else {
    box.innerHTML = '';
    state.cart.forEach((line, i) => {
      const node = el(`<div class="citem"><div class="cinfo"><b>${line.label}</b><small>${money(line.price)}</small></div>
        <div class="qty"><button data-dec="${i}">−</button><span>${line.qty}</span><button data-inc="${i}">+</button></div></div>`);
      box.appendChild(node);
    });
  }
  $('#cartSubtotal').textContent = money(cartTotals().subtotal);
  $('#toCheckout').disabled = !state.cart.length;
  saveCart();
}

function addBuild() {
  if (!(state.sel.bread && state.sel.protein)) return;
  const sel = JSON.parse(JSON.stringify(state.sel));
  const price = buildPrice();
  const key = JSON.stringify(sel);
  const same = state.cart.find((l) => l.kind === 'build' && JSON.stringify(l.sel) === key);
  if (same) same.qty += 1;
  else state.cart.push({ kind: 'build', sel, price, label: buildLabel(), qty: 1 });
  paintCart();
  openSheet('cartSheet');
}

/* ------------------------------------------------------------ sheets */
function openSheet(id) { $('#' + id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeSheet(id) { $('#' + id).hidden = true; if (!$$('.sheetwrap').some((s) => !s.hidden)) document.body.style.overflow = ''; }

function paintCheckout() {
  $('#delFee').textContent = state.type === 'delivery' ? money(state.menu.deliveryFee) : '٠';
  const total = cartTotals().subtotal + (state.type === 'delivery' ? state.menu.deliveryFee : 0);
  $('#checkTotal').textContent = money(total);
  $('#addrFld').style.display = state.type === 'delivery' ? '' : 'none';
}

async function submitOrder() {
  const btn = $('#submitOrder');
  const err = $('#checkErr');
  err.hidden = true;
  const payload = {
    type: state.type,
    name: $('#fName').value.trim(),
    phone: $('#fPhone').value.trim(),
    address: $('#fAddr').value.trim(),
    notes: $('#fNotes').value.trim(),
    items: state.cart.map((l) => l.kind === 'build' ? { kind: 'build', qty: l.qty, sel: l.sel } : { kind: l.kind === 'combo' ? 'combo' : 'ready', id: l.id, qty: l.qty })
  };
  if (payload.name.length < 2) { err.textContent = 'اكتب اسمك'; err.hidden = false; return; }
  if (!/^\+?\d{8,15}$/.test(payload.phone.replace(/[^\d+]/g, ''))) { err.textContent = 'رقم الموبايل مش صح'; err.hidden = false; return; }
  if (payload.type === 'delivery' && payload.address.length < 6) { err.textContent = 'اكتب العنوان للتوصيل'; err.hidden = false; return; }
  btn.disabled = true; btn.textContent = 'بنبعت…';
  try {
    const r = await api('/api/order', { method: 'POST', body: JSON.stringify(payload) });
    if (!r.ok) {
      err.textContent = r.body.error || 'حصلت مشكلة، حاول تاني';
      err.hidden = false;
      return;
    }
    showOffline(false);
    $('#doneNo').textContent = '#' + r.body.order_no;
    $('#doneMsg').textContent = payload.type === 'delivery'
      ? 'التوصيل ' + money(r.body.delivery) + ' — الإجمالي ' + money(r.body.total) + '. هنكلمك على ' + payload.phone + '.'
      : 'الاستلام من الفرع — الإجمالي ' + money(r.body.total) + '. هنكلمك على ' + payload.phone + ' لما يجهز.';
    state.cart = [];
    paintCart();
    closeSheet('checkSheet');
    openSheet('doneSheet');
  } catch (e) {
    showOffline(true);
    err.textContent = 'السيرفر مش بيرد. جرّب تاني.';
    err.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = 'أكّد الطلب';
  }
}

/* ------------------------------------------------------------ owner */
async function ownerStatus() {
  const r = await api('/api/auth');
  state.authed = Boolean(r.body.authed);
  $('#ownerLogin').hidden = state.authed;
  $('#ownerPanel').hidden = !state.authed;
  if (state.authed) await loadOrders();
}
async function loadOrders() {
  const r = await api('/api/orders');
  if (r.status === 401) { state.authed = false; $('#ownerLogin').hidden = false; $('#ownerPanel').hidden = true; return; }
  if (!r.ok) { $('#ordersList').innerHTML = '<p class="empty">مش قادر أجيب الطلبات دلوقتي</p>'; return; }
  state.orders = r.body.orders || [];
  paintOrders();
}
function paintOrders() {
  const list = $('#ordersList');
  const today = new Date().toDateString();
  const todays = state.orders.filter((o) => new Date(o.created_at).toDateString() === today);
  const sum = todays.reduce((s, o) => s + o.total, 0);
  $('#ownerStats').textContent = state.orders.length + ' طلب · النهاردة ' + todays.length + ' · ' + money(sum);
  if (!state.orders.length) { list.innerHTML = '<p class="empty">مفيش طلبات لسه</p>'; return; }
  list.innerHTML = '';
  const names = { new: 'جديد', doing: 'بيتحضر', done: 'خلص', cancel: 'ملغي' };
  for (const o of state.orders) {
    const lines = (o.items || []).map((i) => `<div><span>${i.qty}× ${i.label}</span><span>${money(i.price * i.qty)}</span></div>`).join('');
    const node = el(`<div class="ocard">
      <div class="ohead"><b>#${o.order_no} · ${o.name}</b><small class="st-${o.status}">${names[o.status] || o.status}</small></div>
      <div class="ometa">${fmtTime(o.created_at)} · ${o.type === 'delivery' ? 'توصيل' : 'استلام'} · ${o.phone}</div>
      ${o.address ? `<div class="ometa">${o.address}</div>` : ''}
      <div class="olines">${lines}</div>
      ${o.notes ? `<div class="ometa">ملاحظات: ${o.notes}</div>` : ''}
      <div class="ohead"><small>${o.delivery ? 'توصيل ' + money(o.delivery) : 'بدون توصيل'}</small><b>${money(o.total)}</b></div>
      <div class="ostat">
        ${['new', 'doing', 'done', 'cancel'].map((s) => `<button data-oid="${o.id}" data-st="${s}" class="${o.status === s ? 'on' : ''}">${names[s]}</button>`).join('')}
      </div></div>`);
    list.appendChild(node);
  }
}

/* ------------------------------------------------------------ events */
function bind() {
  $$('.tab').forEach((t) => t.addEventListener('click', () => {
    $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
    state.view = t.dataset.view;
    $('#view-build').hidden = state.view !== 'build';
    $('#view-menu').hidden = state.view !== 'menu';
    $('#bottombar').style.display = state.view === 'build' ? '' : 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  $('#groups').addEventListener('click', (e) => {
    const b = e.target.closest('.ing');
    if (b) toggleIng(b.dataset.g, b.dataset.i);
  });
  $('#combos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-combo]');
    if (!b) return;
    const c = state.menu.combos.find((x) => x.id === b.dataset.combo);
    if (!c) return;
    const same = state.cart.find((l) => l.kind === 'combo' && l.id === c.id);
    if (same) same.qty += 1;
    else state.cart.push({ kind: 'combo', id: c.id, label: c.name, price: c.price, qty: 1 });
    paintCart();
    openSheet('cartSheet');
  });
  $('#menuList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ready]');
    if (!b) return;
    const it = state.menu.ready.find((x) => x.id === b.dataset.ready);
    if (!it) return;
    const same = state.cart.find((l) => l.kind === 'ready' && l.id === it.id);
    if (same) same.qty += 1;
    else state.cart.push({ kind: 'ready', id: it.id, label: it.name, price: it.price, qty: 1 });
    paintCart();
    openSheet('cartSheet');
  });

  $('#addBuild').addEventListener('click', addBuild);
  $('#cartBtn').addEventListener('click', () => { paintCart(); openSheet('cartSheet'); });
  $('#keepShopping').addEventListener('click', () => closeSheet('cartSheet'));
  $('#toCheckout').addEventListener('click', () => { closeSheet('cartSheet'); paintCheckout(); openSheet('checkSheet'); });
  $('#cartItems').addEventListener('click', (e) => {
    const inc = e.target.closest('[data-inc]');
    const dec = e.target.closest('[data-dec]');
    if (inc) { state.cart[+inc.dataset.inc].qty += 1; paintCart(); }
    if (dec) {
      const i = +dec.dataset.dec;
      state.cart[i].qty -= 1;
      if (state.cart[i].qty <= 0) state.cart.splice(i, 1);
      paintCart();
    }
  });
  $('#typeSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    state.type = b.dataset.type;
    $$('#typeSeg button').forEach((x) => x.classList.toggle('on', x === b));
    paintCheckout();
  });
  $('#submitOrder').addEventListener('click', submitOrder);
  $('#doneOk').addEventListener('click', () => closeSheet('doneSheet'));

  $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeSheet(b.dataset.close)));
  $$('.sheetwrap').forEach((s) => s.addEventListener('click', (e) => { if (e.target === s) closeSheet(s.id); }));

  /* owner: /admin or long-press the brand mark */
  $('#ownerLoginBtn').addEventListener('click', async () => {
    const err = $('#ownerErr');
    err.hidden = true;
    const code = $('#ownerCode').value.trim();
    if (!code) { err.textContent = 'اكتب الكود'; err.hidden = false; return; }
    const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ code }) });
    if (!r.ok) { err.textContent = r.body.error || 'الكود غلط'; err.hidden = false; return; }
    $('#ownerCode').value = '';
    await ownerStatus();
  });
  $('#ownerLogout').addEventListener('click', async () => {
    await api('/api/logout', { method: 'POST', body: '{}' });
    state.authed = false;
    $('#ownerLogin').hidden = false;
    $('#ownerPanel').hidden = true;
  });
  $('#ordersList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-oid]');
    if (!b) return;
    b.disabled = true;
    await api('/api/orders/' + b.dataset.oid, { method: 'POST', body: JSON.stringify({ status: b.dataset.st }) });
    await loadOrders();
  });
  $('#codeSave').addEventListener('click', async () => {
    const err = $('#codeErr');
    err.hidden = true;
    const r = await api('/api/code', { method: 'POST', body: JSON.stringify({ current: $('#codeCur').value.trim(), next: $('#codeNew').value.trim() }) });
    if (!r.ok) { err.textContent = r.body.error || 'مش عارف أغيّره'; err.hidden = false; return; }
    $('#codeCur').value = ''; $('#codeNew').value = '';
    err.textContent = 'تم'; err.hidden = false;
  });

  let pressTimer = null;
  const brand = $('#brandMark');
  const start = () => { pressTimer = setTimeout(openOwner, 800); };
  const stop = () => { clearTimeout(pressTimer); };
  brand.addEventListener('touchstart', start, { passive: true });
  brand.addEventListener('touchend', stop);
  brand.addEventListener('touchmove', stop);
  brand.addEventListener('mousedown', start);
  brand.addEventListener('mouseup', stop);
  brand.addEventListener('mouseleave', stop);
}

function openOwner() {
  openSheet('ownerSheet');
  ownerStatus().catch(() => {});
}

/* ------------------------------------------------------------ boot */
async function boot() {
  loadCart();
  paintCart();
  bind();
  try {
    const r = await api('/api/menu');
    if (!r.ok || !r.body.build) throw new Error('menu');
    state.menu = r.body;
    for (const g of state.menu.build) state.sel[g.id] = g.multi ? [] : null;
    state.sel.bread = state.menu.build.find((g) => g.id === 'bread').items[0].id;
    renderGroups();
    renderMenu();
    renderCombos();
    paintStage();
    showOffline(false);
  } catch (e) {
    showOffline(true);
  }
  if (location.pathname.replace(/\/$/, '') === '/admin' || location.hash === '#admin') openOwner();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
}

boot();

/* ------------------------------------------------------------ drag to build */
(function dragToBuild() {
  const HOLD = 180, MOVE = 9;
  let press = null, drag = null, suppress = false;

  const styleEl = document.createElement('style');
  styleEl.textContent = [
    '.ing{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}',
    '.dragghost{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;margin:0;transition:none!important;box-shadow:0 18px 34px -12px rgba(0,0,0,.65);border-color:var(--red2);background:#3A211D}',
    '.dragghost u{color:#FFD79A}',
    'body.dragging .stage{outline:2px dashed rgba(192,57,43,.8);outline-offset:4px}',
    'body.over .stage{outline-style:solid;outline-width:3px}',
    '.drophint{color:var(--muted);font-size:12.5px;margin:2px 2px 8px;display:flex;gap:6px;align-items:center}',
    '.drophint::before{content:"↕";font-size:14px;color:var(--gold)}',
    '.ingph{display:block;width:100%;height:62px;object-fit:cover;border-radius:12px;margin-bottom:8px;background:#FBEECF}',
    '.ingph.ph{background:linear-gradient(135deg,#FDF5E4,#F6E7C9)}'
  ].join('');
  document.head.appendChild(styleEl);

  const stageEl = () => document.querySelector('.stage');

  function addHint() {
    const box = document.querySelector('#groups');
    if (!box || document.querySelector('.drophint')) return;
    const p = document.createElement('p');
    p.className = 'drophint';
    p.textContent = 'اسحب المكوّن لفوق على الساندوتش، أو دوس عليه';
    box.parentNode.insertBefore(p, box);
  }

  function overStage(x, y) {
    const s = stageEl();
    if (!s) return false;
    const r = s.getBoundingClientRect();
    return x > r.left - 20 && x < r.right + 20 && y > r.top - 50 && y < r.bottom + 50;
  }

  function move(x, y) {
    if (!drag) return;
    drag.ghost.style.left = (x - drag.ox) + 'px';
    drag.ghost.style.top = (y - drag.oy) + 'px';
    drag.ghost.style.transform = 'scale(1.03) rotate(-2.5deg)';
    document.body.classList.toggle('over', overStage(x, y));
  }

  function begin(x, y) {
    if (!press) return;
    const btn = press.btn;
    const r = btn.getBoundingClientRect();
    const g = btn.cloneNode(true);
    g.classList.add('dragghost');
    g.style.width = r.width + 'px';
    g.style.height = r.height + 'px';
    g.setAttribute('aria-hidden', 'true');
    document.body.appendChild(g);
    drag = { btn, gid: btn.dataset.g, iid: btn.dataset.i, ox: x - r.left, oy: y - r.top, ghost: g };
    document.body.classList.add('dragging');
    btn.style.opacity = '.35';
    move(x, y);
    const s = stageEl();
    if (s) {
      const sr = s.getBoundingClientRect();
      if (sr.bottom < 80 || sr.top > window.innerHeight - 140) s.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
  }

  function dropIng(gid, iid) {
    const g = state.menu && state.menu.build.find((x) => x.id === gid);
    if (!g) return;
    if (g.multi) {
      const cur = state.sel[gid] || [];
      if (!cur.includes(iid)) cur.push(iid);
      state.sel[gid] = cur;
    } else {
      state.sel[gid] = iid;
    }
    renderGroups();
    paintStage();
  }

  function finish(x, y) {
    if (!drag) return;
    const d = drag;
    const over = overStage(x, y);
    drag = null;
    document.body.classList.remove('dragging');
    document.body.classList.remove('over');
    d.btn.style.opacity = '';
    d.ghost.style.transition = 'transform .18s ease, opacity .18s ease';
    d.ghost.style.opacity = '0';
    if (over) dropIng(d.gid, d.iid);
    setTimeout(() => d.ghost.remove(), 220);
    suppress = true;
    setTimeout(() => { suppress = false; }, 420);
  }

  function clearPress() {
    if (press && press.timer) clearTimeout(press.timer);
    press = null;
  }

  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest ? e.target.closest('.ing') : null;
    if (!btn) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearPress();
    press = { btn, x: e.clientX, y: e.clientY };
    press.timer = setTimeout(() => { if (press && !drag) begin(press.x, press.y); }, HOLD);
  }, { passive: true });

  document.addEventListener('pointermove', (e) => {
    if (drag) {
      move(e.clientX, e.clientY);
      if (e.clientY < 90) window.scrollBy(0, -18);
      else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 18);
      return;
    }
    if (!press) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > MOVE) {
      if (Math.abs(dx) > Math.abs(dy) + 4) begin(e.clientX, e.clientY);
      else if (d > 16) clearPress();
    }
  }, { passive: true });

  document.addEventListener('pointerup', (e) => {
    if (drag) { finish(e.clientX, e.clientY); clearPress(); return; }
    clearPress();
  }, { passive: true });

  document.addEventListener('pointercancel', () => {
    if (drag) finish(-999, -999);
    clearPress();
  }, { passive: true });

  document.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });

  document.addEventListener('click', (e) => {
    if (!suppress) return;
    suppress = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  const t = setInterval(() => { if (document.querySelector('#groups')) { addHint(); clearInterval(t); } }, 400);
  setTimeout(addHint, 1500);
})();
