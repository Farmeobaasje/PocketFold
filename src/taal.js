// 10.26: bij het eerste bezoek de taal van de browser. Kent PocketFold die niet, dan Engels. Een eigen keuze blijft staan.
try{if(!localStorage.getItem('foldgba-language'))localStorage.setItem('foldgba-language',(navigator.languages||[navigator.language]).map(l=>String(l).slice(0,2).toLowerCase()).find(l=>['nl','en','es','de'].includes(l))||'en')}catch{}
