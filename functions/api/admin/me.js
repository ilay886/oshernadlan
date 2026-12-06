import { json } from '../../_lib.js';
export const onRequestGet = ({ data }) => json({ email: data.email });
