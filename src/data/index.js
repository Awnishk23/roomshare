// Every screen imports data functions from here. Which backend you get depends on
// whether Supabase settings are present (see config.js).
import { IS_DEMO } from './config';
import * as demo from './demo';
import * as real from './supabase';

export const api = IS_DEMO ? demo : real;
export { IS_DEMO };
