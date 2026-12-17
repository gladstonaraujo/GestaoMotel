/* Proteção global dos campos numéricos (<input type="number">).
   O navegador deixa digitar "-", "+", "e" e repetir sinais ("1--0000000") mesmo com min="0".
   Aqui isso é barrado na digitação, na colagem e em qualquer outra forma de entrada, para todos
   os campos, inclusive os criados por JavaScript. O servidor continua validando de qualquer forma. */
const VALOR_MAXIMO_PADRAO = 10000000; // o mesmo limite de utils/validar.js (valorPositivo)

function campoAceitaSomenteInteiro(campo){
  const passo = campo.getAttribute('step');
  return passo!==null && passo!=='any' && Number.isInteger(Number(passo));
}

// Transforma texto digitado/colado em um número "limpo": só dígitos e um separador decimal,
// no máximo 2 casas (ou nenhuma, em campos inteiros). Entende "1.234,56" e "1,234.56".
function normalizarNumeroTexto(texto, inteiro=false){
  let t = String(texto ?? '').replace(/[^\d.,]/g,'');
  if(!t) return '';
  if(/^\d{1,3}(\.\d{3})+(,\d*)?$/.test(t)) t = t.replace(/\./g,'').replace(',','.');
  else if(/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g,'');
  else t = t.replace(',','.');
  const [inteira, ...resto] = t.split('.');
  if(inteiro || !resto.length) return inteira.replace(/^0+(?=\d)/,'');
  return inteira.replace(/^0+(?=\d)/,'') + '.' + resto.join('').slice(0,2);
}

if(typeof document!=='undefined'){
  const ehNumerico = alvo => alvo instanceof HTMLInputElement && alvo.type==='number';
  const permiteNegativo = campo => campo.hasAttribute('min') && Number(campo.min)<0;

  document.addEventListener('keydown', ev=>{
    const campo=ev.target;
    if(!ehNumerico(campo) || ev.ctrlKey || ev.metaKey || ev.altKey || ev.key.length!==1) return;
    const inteiro=campoAceitaSomenteInteiro(campo);
    const permitido = /\d/.test(ev.key) || (!inteiro && (ev.key==='.' || ev.key===',')) || (ev.key==='-' && permiteNegativo(campo));
    if(!permitido) ev.preventDefault();
  });

  document.addEventListener('paste', ev=>{
    const campo=ev.target;
    if(!ehNumerico(campo)) return;
    ev.preventDefault();
    const limpo=normalizarNumeroTexto(ev.clipboardData?.getData('text'), campoAceitaSomenteInteiro(campo));
    if(!limpo) return;
    campo.value=limpo;
    campo.dispatchEvent(new Event('input',{bubbles:true}));
  });

  // Rede de segurança para o que escapar do teclado (arrastar texto, teclados de celular, extensões).
  document.addEventListener('input', ev=>{
    const campo=ev.target;
    if(!ehNumerico(campo)) return;
    // texto incompleto (ex.: "12.") conta como inválido para o navegador: só limpa ao sair do campo
    if(campo.validity.badInput) return;
    const inteiro=campoAceitaSomenteInteiro(campo);
    let valor=campo.value;
    if(valor==='') return;
    if(!permiteNegativo(campo) && valor.startsWith('-')) valor=valor.slice(1);
    if(inteiro) valor=valor.replace(/[.,].*$/,'');
    else valor=valor.replace(/(\.\d{2})\d+$/,'$1');
    const maximo = campo.max!=='' ? Number(campo.max) : (inteiro ? null : VALOR_MAXIMO_PADRAO);
    if(maximo!==null && Number(valor)>maximo) valor=String(maximo);
    if(valor!==campo.value) campo.value=valor;
  });

  document.addEventListener('focusout', ev=>{
    if(ehNumerico(ev.target) && ev.target.validity.badInput) ev.target.value='';
  });

  // Rolar a página com o campo focado alterava o valor sem a pessoa perceber.
  document.addEventListener('wheel', ev=>{
    if(ehNumerico(ev.target) && document.activeElement===ev.target) ev.target.blur();
  }, {passive:true});

  // Teclado numérico no celular (com vírgula, quando o campo aceita centavos).
  document.addEventListener('focusin', ev=>{
    const campo=ev.target;
    if(ehNumerico(campo) && !campo.hasAttribute('inputmode')) campo.setAttribute('inputmode', campoAceitaSomenteInteiro(campo) ? 'numeric' : 'decimal');
  });
}

if(typeof module!=='undefined') module.exports={normalizarNumeroTexto,campoAceitaSomenteInteiro,VALOR_MAXIMO_PADRAO};
