import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('studysync_theme');
    return saved === 'light' ? 'light' : 'aurora';
  });

  useEffect(() => {
    const sanitizedTheme = theme === 'light' ? 'light' : 'aurora';
    document.documentElement.setAttribute('data-theme', sanitizedTheme);
    localStorage.setItem('studysync_theme', sanitizedTheme);
  }, [theme]);

  const toggleTheme = (newTheme) => {
    setTheme(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme: toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
