import {useEffect,useState,type CSSProperties,type KeyboardEvent} from 'react';
import {Alert,Button,Checkbox,Form,Input,Tabs,theme} from 'antd';
import {ArrowRightOutlined} from '@ant-design/icons';
import {getAuth,passwordStrength,validateAccount,validatePassword,type AuthError} from './auth.ts';
import type {UiLanguage} from './ui_language.ts';

type Mode='login'|'register'|'reset';
type Values={account:string;displayName?:string;code?:string;password:string;confirm?:string};
type Notice='signout'|'expired'|'required'|'reset';
const zh={
 service:'本机 · 演示身份服务',serviceNote:'账号只保存在这台设备的浏览器里，不会发送到任何服务器，也不是真实的访问控制。',
 title:{login:'欢迎回来',register:'创建账号',reset:'重置密码'},
 lead:{login:'进入你的工作空间。',register:'几步即可开始，账号不会离开这台设备。',reset:'验证账号后设置新密码。'},
 tabs:['登录','注册','找回密码'],
 account:'账号',accountPlaceholder:'邮箱、用户名或手机号',displayName:'显示名称',displayNamePlaceholder:'留空则使用账号',
 code:'验证码',codeRequired:'请输入演示验证码',getCode:'获取演示验证码',resendIn:(seconds:number)=>`${seconds} 秒后可重新获取`,
 demoCode:(code:string)=>`演示验证码 ${code}。本机生成，只用于走通流程，不会发送邮件或短信。`,
 accountHint:'3–64 个字符即可，不强制邮箱或手机号。请勿填写真实使用的密码。',
 passwordHint:'至少 8 位，建议混合大小写、数字和符号。',password:'密码',newPassword:'新密码',confirm:'确认密码',
 strength:{weak:'弱',medium:'中',strong:'强'},strengthLabel:'强度',capsLock:'大写锁定已开启。',
 rememberAccount:'记住账号',staySignedIn:'保持登录',forgot:'忘记密码？',or:'或',demo:'进入演示控制台',noAccount:'还没有账号？',haveAccount:'已有账号？',back:'返回登录',
 submit:{login:'登录',register:'创建账号并进入',reset:'重置新密码'},lockedButton:(seconds:number)=>`请在 ${seconds} 秒后重试`,
 accountProblem:{required:'请输入账号',length:'账号需为 3–64 个字符',whitespace:'账号不能包含空格'},
 passwordProblem:{required:'请输入密码',length:'密码至少 8 位','edge-space':'密码首尾不能有空格'},
 error:{invalid:'账号或密码不正确。',locked:(seconds:number)=>`尝试次数过多，请在 ${seconds} 秒后重试。`,exists:'该账号已注册，请直接登录。',unknown:'找不到该账号。',code:'验证码不正确或已过期，请重新获取。',storage:'浏览器存储不可用，无法保存账号和登录状态。请检查站点存储权限，或改用演示入口。',confirm:'两次输入的密码不一致。'},
 notice:{signout:'你已退出登录。',expired:'登录已过期，请重新登录。',required:'请登录后继续。',reset:'密码已重置，请用新密码登录。'},
};
type Copy=typeof zh;
const en:Copy={
 service:'On this device · Demo identity service',serviceNote:'Accounts live only in this browser. Nothing is sent to a server, and this is not real access control.',
 title:{login:'Welcome back',register:'Create account',reset:'Reset password'},
 lead:{login:'Enter your workspace.',register:'A few steps to get started. The account never leaves this device.',reset:'Verify the account, then choose a new password.'},
 tabs:['Sign in','Create account','Reset password'],
 account:'Account',accountPlaceholder:'Email, username, or phone',displayName:'Display name',displayNamePlaceholder:'Defaults to your account',
 code:'Verification code',codeRequired:'Enter the demo code',getCode:'Get demo code',resendIn:(seconds:number)=>`Resend in ${seconds}s`,
 demoCode:(code:string)=>`Demo code ${code}. Generated on this device to walk through the flow. No email or SMS is sent.`,
 accountHint:'3–64 characters. Email or phone format is not required. Do not use a real password.',
 passwordHint:'At least 8 characters. Mix case, digits, and symbols.',password:'Password',newPassword:'New password',confirm:'Confirm password',
 strength:{weak:'Weak',medium:'Fair',strong:'Strong'},strengthLabel:'Strength',capsLock:'Caps Lock is on.',
 rememberAccount:'Remember account',staySignedIn:'Stay signed in',forgot:'Forgot password?',or:'or',demo:'Open demo console',noAccount:'New here?',haveAccount:'Already have an account?',back:'Back to sign in',
 submit:{login:'Sign in',register:'Create account and continue',reset:'Set new password'},lockedButton:(seconds:number)=>`Try again in ${seconds}s`,
 accountProblem:{required:'Enter your account',length:'Account must be 3–64 characters',whitespace:'Account cannot contain spaces'},
 passwordProblem:{required:'Enter your password',length:'Password must be at least 8 characters','edge-space':'Password cannot start or end with a space'},
 error:{invalid:'The account or password is incorrect.',locked:(seconds:number)=>`Too many attempts. Try again in ${seconds} seconds.`,exists:'That account already exists. Sign in instead.',unknown:'Account not found.',code:'The code is wrong or has expired. Get a new one.',storage:'Browser storage is unavailable, so accounts and sessions cannot be saved. Check site storage permissions or use the demo entry.',confirm:'The passwords do not match.'},
 notice:{signout:'You are signed out.',expired:'Your session expired. Sign in again.',required:'Sign in to continue.',reset:'Password updated. Sign in with the new password.'},
};
const copy:Record<UiLanguage,Copy>={'zh-CN':zh,en};

/** 公开登录页的身份卡片：登录、注册、找回密码共用一张表单，由本机演示身份服务处理。 */
export function AuthCard({language,onEnter,reason}:{language:UiLanguage;onEnter:()=>void;reason:string|null}){
 const t=copy[language],auth=getAuth(),{token}=theme.useToken();
 const [form]=Form.useForm<Values>();
 const [mode,setMode]=useState<Mode>('login'),[busy,setBusy]=useState(false);
 const [problem,setProblem]=useState<{error:AuthError;retryAfterSec?:number}|null>(null);
 const [notice,setNotice]=useState<Notice|null>(reason==='signout'||reason==='expired'||reason==='required'?reason:null);
 const [password,setPassword]=useState(''),[capsOn,setCapsOn]=useState(false);
 const [rememberAccount,setRememberAccount]=useState(()=>!!auth.rememberedAccount()),[staySignedIn,setStaySignedIn]=useState(false);
 const [code,setCode]=useState<{value:string;nextAt:number}|null>(null),[lockedUntil,setLockedUntil]=useState(0),[clock,setClock]=useState(0);
 const counting=lockedUntil>Date.now()||(code?.nextAt??0)>Date.now();
 useEffect(()=>{if(!counting)return;const timer=setInterval(()=>setClock(Date.now()),250);return()=>clearInterval(timer)},[counting]);
 const lockedSeconds=lockedUntil?Math.max(0,Math.ceil((lockedUntil-(clock||Date.now()))/1000)):0;
 const cooldownSeconds=code?Math.max(0,Math.ceil((code.nextAt-(clock||Date.now()))/1000)):0;
 useEffect(()=>{form.focusField(mode==='login'&&auth.rememberedAccount()?'password':'account')},[mode,form]);
 function switchMode(next:Mode){form.resetFields();setProblem(null);setPassword('');setCode(null);setCapsOn(false);setMode(next)}
 function caps(event:KeyboardEvent<HTMLInputElement>){setCapsOn(event.getModifierState?.('CapsLock')??false)}
 function sendCode(){
  const result=auth.requestCode({account:form.getFieldValue('account')||'',purpose:mode==='register'?'register':'reset'});
  if(!result.ok){setProblem({error:'storage'});return}
  setCode({value:result.code,nextAt:Date.now()+result.cooldownSec*1000});form.focusField('code');
 }
 async function submit(values:Values){
  if(busy)return;
  setBusy(true);setProblem(null);
  const result=mode==='login'?await auth.authenticate({account:values.account,password:values.password,remember:staySignedIn,rememberAccount})
   :mode==='register'?await auth.register({account:values.account,displayName:values.displayName,password:values.password,code:values.code||'',remember:staySignedIn})
   :await auth.resetPassword({account:values.account,code:values.code||'',password:values.password});
  setBusy(false);
  if(result.ok){
   if(mode==='reset'){form.resetFields(['displayName','code','password','confirm']);setPassword('');setCode(null);setMode('login');setNotice('reset');return}
   onEnter();return;
  }
  // 失败时保留账号，只清除密码；验证码失效时要求重新获取。
  if(result.error!=='unknown')form.resetFields(['password']);
  setPassword('');
  if(result.error==='code')setCode(null);
  if(result.error==='locked'&&result.retryAfterSec)setLockedUntil(Date.now()+result.retryAfterSec*1000);
  setProblem({error:result.error,retryAfterSec:result.retryAfterSec});
 }
 const problemText=problem?(problem.error==='locked'?t.error.locked(lockedSeconds||problem.retryAfterSec||0):t.error[problem.error]):null;
 const accountRule={validator:(_:unknown,value:string)=>{const issue=validateAccount(value||'');return issue?Promise.reject(new Error(t.accountProblem[issue])):Promise.resolve()}};
 const passwordRule={validator:(_:unknown,value:string)=>{const issue=validatePassword(value||'');return issue?Promise.reject(new Error(t.passwordProblem[issue])):Promise.resolve()}};
 const strength=passwordStrength(password);
 const submitLabel=lockedSeconds>0?t.lockedButton(lockedSeconds):t.submit[mode];
 const tone={'--auth-ok':token.colorSuccess,'--auth-warn':token.colorWarning,'--auth-danger':token.colorError} as CSSProperties;
 return <div className="public-auth-form" style={tone}>
  <h2>{t.title[mode]}</h2><p className="public-auth-lead">{t.lead[mode]}</p>
  <div className="public-auth-service"><span><strong>{t.service}</strong>{t.serviceNote}</span></div>
  <Tabs className="public-auth-tabs" centered activeKey={mode} onChange={key=>switchMode(key as Mode)} items={t.tabs.map((label,index)=>({key:(['login','register','reset'] as Mode[])[index],label}))}/>
  <Form name="auth" form={form} layout="vertical" initialValues={{account:auth.rememberedAccount()}} onFinish={submit} onFinishFailed={({errorFields})=>{if(errorFields[0])form.focusField(errorFields[0].name)}}>
   {!auth.persistent&&<Alert className="public-auth-alert" type="warning" showIcon title={t.error.storage}/>}
   {notice&&<Alert className="public-auth-alert" type={notice==='reset'?'success':'info'} showIcon closable title={t.notice[notice]} onClose={()=>setNotice(null)}/>}
   {problemText&&<Alert className="public-auth-alert" type="error" showIcon title={problemText}/>}
   <Form.Item name="account" label={t.account} rules={[accountRule]} extra={mode==='register'?t.accountHint:undefined}><Input size="medium" autoComplete="username" placeholder={t.accountPlaceholder} autoCapitalize="none" spellCheck={false}/></Form.Item>
   {mode==='register'&&<Form.Item name="displayName" label={t.displayName}><Input size="medium" maxLength={32} placeholder={t.displayNamePlaceholder} autoComplete="nickname"/></Form.Item>}
   {mode!=='login'&&<Form.Item name="code" label={t.code} rules={[{required:true,whitespace:true,message:t.codeRequired}]} extra={code?<span className="auth-hint" role="status">{t.demoCode(code.value)}</span>:undefined}>
    <Input size="medium" autoComplete="one-time-code" addonAfter={<Button htmlType="button" onClick={sendCode} disabled={cooldownSeconds>0}>{cooldownSeconds>0?t.resendIn(cooldownSeconds):t.getCode}</Button>}/>
   </Form.Item>}
   <Form.Item name="password" label={mode==='reset'?t.newPassword:t.password} rules={[passwordRule]} extra={
    mode==='login'?(capsOn?<span className="auth-hint" data-tone="warn" role="status">{t.capsLock}</span>:undefined)
    :<><span className="auth-strength" data-level={password?strength.level:'empty'} aria-hidden="true"><i/><i/><i/></span><span className="auth-hint">{t.strengthLabel}：{t.strength[strength.level]} · {t.passwordHint}</span></>
   }><Input.Password size="medium" autoComplete={mode==='login'?'current-password':'new-password'} onKeyDown={caps} onKeyUp={caps} onChange={event=>setPassword(event.target.value)}/></Form.Item>
   {mode!=='login'&&<Form.Item name="confirm" label={t.confirm} dependencies={['password']} rules={[{validator:(_,value:string)=>!value||value===form.getFieldValue('password')?Promise.resolve():Promise.reject(new Error(t.error.confirm))}]}><Input.Password size="medium" autoComplete="new-password"/></Form.Item>}
   {mode==='login'&&<div className="public-auth-options"><span><Checkbox checked={rememberAccount} onChange={event=>{setRememberAccount(event.target.checked);auth.setRememberedAccount(event.target.checked?String(form.getFieldValue('account')||''):null)}}>{t.rememberAccount}</Checkbox><Checkbox checked={staySignedIn} onChange={event=>setStaySignedIn(event.target.checked)}>{t.staySignedIn}</Checkbox></span><a onClick={()=>switchMode('reset')}>{t.forgot}</a></div>}
   <Button type="primary" htmlType="submit" block loading={busy} disabled={!auth.persistent||lockedSeconds>0}>{submitLabel}</Button>
   {mode==='login'?<>
    <div className="public-auth-divider">{t.or}</div>
    <Button block className="public-demo-link" htmlType="button" onClick={()=>{auth.startDemo();onEnter()}}>{t.demo}<ArrowRightOutlined/></Button>
    <p className="public-auth-foot">{t.noAccount} <a onClick={()=>switchMode('register')}>{t.tabs[1]}</a></p>
   </>:<p className="public-auth-foot">{t.haveAccount} <a onClick={()=>switchMode('login')}>{t.back}</a></p>}
  </Form>
 </div>;
}
