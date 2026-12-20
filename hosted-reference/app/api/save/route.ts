import {env} from 'cloudflare:workers'
import {handleHQ} from '../../../lib/hq'
export async function POST(req:Request){
 if(!env.DB)return Response.json({error:'档案库暂时离线'},{status:503})
 try{return await handleHQ(req,env.DB,env.BUCKET)}
 catch{return Response.json({error:'档案服务暂时无法处理请求，请稍后重试'},{status:503})}
}
