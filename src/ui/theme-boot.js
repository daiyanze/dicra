// THEME_BOOT (theme.ts) as a file, for pages that may not hold inline scripts
(function(){var s=null;try{s=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=s==="dark"||s==="light"?s:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})();
