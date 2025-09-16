import React, { createContext, useContext, useState, ReactNode } from "react";

interface SettingsContextType {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  animationQuality: "low" | "medium" | "high";
  setSoundEnabled: (enabled: boolean) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setAnimationQuality: (quality: "low" | "medium" | "high") => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(
  undefined
);

interface SettingsProviderProps {
  children: ReactNode;
}

export const SettingsProvider: React.FC<SettingsProviderProps> = ({
  children,
}) => {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [animationQuality, setAnimationQuality] = useState<
    "low" | "medium" | "high"
  >("high");

  return (
    <SettingsContext.Provider
      value={{
        soundEnabled,
        hapticsEnabled,
        animationQuality,
        setSoundEnabled,
        setHapticsEnabled,
        setAnimationQuality,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = (): SettingsContextType => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
};
