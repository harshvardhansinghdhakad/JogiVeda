import {origin} from '../lib/store';
import {AI_BOTS} from '../lib/source-seo';
export const dynamic='force-dynamic';
export default function robots(){return {rules:['*',...AI_BOTS].map(userAgent=>({userAgent,allow:'/',disallow:['/admin','/account','/checkout','/api/','/reset-password','/webhooks/']})),sitemap:origin()+'/sitemap.xml'};}

