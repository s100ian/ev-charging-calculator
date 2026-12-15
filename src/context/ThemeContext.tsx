import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
    theme: Theme;
}

const DARK_QUERY = "(prefers-color-scheme: dark)";

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const getSystemTheme = (): Theme =>
    window.matchMedia(DARK_QUERY).matches ? "dark" : "light";

const subscribeToSystemTheme = (onChange: () => void) => {
    const mediaQuery = window.matchMedia(DARK_QUERY);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    // Follow the device's light/dark setting, including changes while the app is open
    const theme = useSyncExternalStore(subscribeToSystemTheme, getSystemTheme);

    // Drop the preference saved by the former manual theme toggle
    useEffect(() => {
        try {
            localStorage.removeItem("theme");
        } catch {
            // localStorage unavailable (incognito, quota exceeded, disabled)
        }
    }, []);

    useEffect(() => {
        const root = window.document.documentElement;
        root.setAttribute("data-theme", theme);
        root.style.colorScheme = theme;

        const themeColorMeta = window.document.querySelector('meta[name="theme-color"]');
        if (themeColorMeta) {
            themeColorMeta.setAttribute("content", theme === "dark" ? "#18181b" : "#f9fafb");
        }
    }, [theme]);

    return (
        <ThemeContext.Provider value={{ theme }}>
            {children}
        </ThemeContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
};
