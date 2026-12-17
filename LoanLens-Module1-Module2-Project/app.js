const form = document.querySelector('#loan-form');
const fields = [...form.querySelectorAll('input, select')];
const toast = document.querySelector('#toast');
const rules = {
  name: v => v.trim().length >= 3 ? '' : 'Enter the applicant’s full name.',
  age: v => v >= 21 && v <= 70 ? '' : 'Age must be between 21 and 70.',
  email: v => /^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter a valid email address.',
  phone: v => /^\d{10}$/.test(v.replace(/\s|-/g,'')) ? '' : 'Use a 10 digit phone number.',
  income: v => Number(v) > 0 ? '' : 'Income must be greater than zero.',
  employment: v => v ? '' : 'Select employment status.',
  credit: v => v >= 300 && v <= 900 ? '' : 'Credit score must be 300-900.',
  existingEmi: v => Number(v) >= 0 ? '' : 'Enter 0 if there are no EMIs.',
  loanAmount: v => Number(v) >= 10000 ? '' : 'Minimum loan amount is ₹10,000.',
  proposedEmi: v => Number(v) > 0 ? '' : 'Enter the proposed EMI.',
  tenure: v => v >= 12 && v <= 360 ? '' : 'Tenure must be 12-360 months.',
  history: v => v ? '' : 'Select repayment history.'
};
function validate(input){const message=rules[input.name](input.value); const label=input.closest('label');label.classList.toggle('invalid',!!message);label.querySelector('small').textContent=message;return !message}
function completion(){const valid=fields.filter(f=>f.value && !rules[f.name](f.value)).length;const value=Math.round(valid/fields.length*100);document.querySelector('#completion').textContent=value+'%';document.querySelector('#progress-bar').style.width=value+'%'}
fields.forEach(input=>input.addEventListener('input',()=>{if(input.value)validate(input);completion()}));
form.addEventListener('submit',async e=>{e.preventDefault();const okay=fields.map(validate).every(Boolean);completion();if(!okay)return;const submit=form.querySelector('[type="submit"]');submit.disabled=true;submit.textContent='Saving…';try{const applicant=Object.fromEntries(new FormData(form).entries());const response=await fetch('/api/applicants',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(applicant)});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to save applicant.');toast.textContent=`${result.name}'s profile was validated and saved locally.`;toast.classList.add('show');form.reset();completion()}catch(error){toast.textContent=error.message;toast.classList.add('show')}finally{submit.innerHTML='Validate &amp; save applicant <span>→</span>';submit.disabled=false;setTimeout(()=>toast.classList.remove('show'),3500)}});
document.querySelector('#clear-form').addEventListener('click',()=>{form.reset();fields.forEach(f=>f.closest('label').classList.remove('invalid'));document.querySelectorAll('label small').forEach(x=>x.textContent='');completion()});
document.querySelectorAll('.nav-item:not(.disabled)').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));button.classList.add('active');document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));const isIntake=button.dataset.view==='intake';document.querySelector('#intake-view').classList.toggle('active',isIntake);document.querySelector('#preprocess-view').classList.toggle('active',!isIntake);document.querySelector('#module-label').textContent=isIntake?'MODULE 01':'MODULE 02';document.querySelector('#page-title').textContent=isIntake?'Applicant intake':'Data preprocessing'}));
const raw=[['Aarav Mehta','₹ 65,000','742','Salaried','Clean'],['Diya Nair','—','681','Self-employed','Missing income'],['Kabir Shah','₹ 48,000','710','Salaried','Clean'],['Meera Iyer','₹ 92,000','742','Salaried','Duplicate'],['Rohan Desai','₹ 38,000','N/A','Business owner','Invalid score'],['Sara Khan','₹ 56,000','698','Salaried','Clean'],['Aarav Mehta','₹ 65,000','742','Salaried','Duplicate'],['Vikram Rao','₹ 74,000','755','Salaried','Clean']];
const cleaned=[['Aarav Mehta','₹ 65,000','742','Salaried','Clean'],['Diya Nair','₹ 54,500','681','Self-employed','Imputed'],['Kabir Shah','₹ 48,000','710','Salaried','Clean'],['Meera Iyer','₹ 92,000','742','Salaried','Clean'],['Sara Khan','₹ 56,000','698','Salaried','Clean'],['Vikram Rao','₹ 74,000','755','Salaried','Clean']];
function render(rows,done=false){document.querySelector('#data-table').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td class="${r[1]==='—'?'flag':''}">${r[1]}</td><td class="${r[2]==='N/A'?'flag':''}">${r[2]}</td><td>${r[3]}</td><td><span class="pill ${r[4]==='Clean'||r[4]==='Imputed'?'':'attention'}">${r[4]}</span></td></tr>`).join('');}render(raw);
document.querySelector('#run-cleaning').addEventListener('click',e=>{e.currentTarget.textContent='Processing…';e.currentTarget.disabled=true;document.querySelector('#issue-count').textContent='4';setTimeout(()=>{document.querySelectorAll('.pipeline-step').forEach((step,i)=>setTimeout(()=>{step.classList.add('done');step.querySelector('em').textContent='Complete'},i*280));render(cleaned,true);document.querySelector('#clean-count').textContent='6';document.querySelector('#table-caption').textContent='Clean dataset - standardized and ready';document.querySelector('#clean-summary').classList.add('show');e.currentTarget.innerHTML='Preprocessing complete <span>✓</span>'},350)});
