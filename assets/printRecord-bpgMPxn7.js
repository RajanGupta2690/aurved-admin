function e(e){let t=window.open(``,`_blank`);if(!t)return!1;t.opener=null;let n=t.document;n.documentElement.lang=document.documentElement.lang||`en`,n.documentElement.dir=document.documentElement.dir||`ltr`,n.title=`${e.type} | ${e.institution}`;let r=n.createElement(`style`);r.textContent=`
    :root { font: 16px Georgia, serif; color: #1c1917; }
    body { margin: 2rem auto; max-width: 48rem; padding: 0 1.5rem; }
    header { border-bottom: 2px solid #a05a3c; margin-bottom: 1.5rem; padding-bottom: 1rem; }
    h1 { margin: .25rem 0; }
    dl { margin: 0; }
    dt { color: #57534e; font: 600 0.8rem system-ui, sans-serif; text-transform: uppercase; }
    dd { margin: .25rem 0 1rem; overflow-wrap: anywhere; white-space: pre-wrap; }
    dl > div { break-inside: avoid; }
    button { padding: .5rem 1rem; font: inherit; }
    @media print {
      body { margin: 0; max-width: none; padding: 0; }
      button { display: none; }
    }
    @page { margin: 20mm; }
  `,n.head.append(r);let i=(e,t)=>{let r=n.createElement(e);return r.textContent=t,r},a=n.createElement(`header`);a.append(i(`p`,e.institution),i(`h1`,e.type));let o=n.createElement(`dl`);for(let t of e.fields.filter(e=>e.value)){let e=n.createElement(`div`);e.append(i(`dt`,t.label),i(`dd`,t.value)),o.append(e)}let s=i(`button`,`Print`);s.addEventListener(`click`,()=>t.print());let c=n.createElement(`main`);return c.append(a,o),n.body.replaceChildren(c,s),!0}export{e as t};