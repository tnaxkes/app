import { useState, useEffect } from "react";

export function useUser() {
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("user_name");
    if (stored) {
      setUserName(stored);
    }
  }, []);

  const registerUser = (name: string) => {
    localStorage.setItem("user_name", name);
    setUserName(name);
  };

  return { userName, registerUser };
}
