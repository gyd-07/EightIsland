// 8 × 10 display. Corner steps follow the original clock.
const digits=[
'M1 0H7V1H8V9H7V10H1V9H0V1H1ZM2 1V9H6V1Z',
'M3 0H5V9H8V10H0V9H3V2H1V1H3Z',
'M1 0H7V1H8V5H7V6H2V9H8V10H0V6H1V5H6V1H2V3H0V1H1Z',
'M0 0H7V1H8V4H7V6H8V9H7V10H0V9H6V6H2V5H6V1H0Z',
'M0 0H2V6H5V0H7V6H8V7H7V10H5V7H0Z',
'M0 0H8V1H2V4H7V5H8V9H7V10H0V9H6V5H0Z',
'M1 0H7V1H2V4H7V5H8V9H7V10H1V9H0V1H1ZM2 5V9H6V5Z',
'M0 0H8V4H7V5H6V6H5V10H3V6H4V5H5V4H6V1H0Z',
'M1 0H7V1H8V4H7V5H8V9H7V10H1V9H0V5H1V4H0V1H1ZM2 1V4H6V1ZM2 5V9H6V5Z',
'M1 0H7V1H8V9H7V10H1V9H6V6H1V5H0V1H1ZM2 1V5H6V1Z']
function glyph(c){
 const colon=c===':'
 return '<svg aria-hidden="true" class="'+(colon?'sep':'digit')+'" viewBox="0 0 '+(colon?2:8)+' 10"><path fill-rule="evenodd" d="'+(colon?'M0 2h2v2H0zM0 6h2v2H0z':digits[c])+'"/></svg>'
}
const pad=v=>String(Math.floor(v)).padStart(2,'0')
function fmt(ms,sec=true){let t=Math.max(0,ms/1000);return pad(t/3600)+':'+pad(t/60%60)+(sec?':'+pad(t%60):'')}
