// Kept free of React imports: layout.tsx (a server component) uses it.
export const THEME_KEY = "wexp-theme";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Runs before the page paints, to avoid a flash of the wrong theme. */
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t!=="light"&&matchMedia("${DARK_QUERY}").matches))document.documentElement.classList.add("dark")}catch(e){}`;
