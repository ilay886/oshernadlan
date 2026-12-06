import { json, media } from '../../_lib.js';
export const onRequestGet = ({ data, env }) => { const m = media(env); return json({ email: data.email, maxMB: m ? Math.floor(m.max / 1048576) : 0 }); };
