import React,{lazy,Suspense} from 'react';
const Store=lazy(()=>import('./Store.jsx'));
const Admin=lazy(()=>import('./Admin.jsx'));
export default function App(){const Page=location.pathname.startsWith('/admin')?Admin:Store;return <Suspense fallback={<div className="loading">Récolia…</div>}><Page/></Suspense>}
