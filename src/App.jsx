import { useState } from "react";
import Login from "./Login";
import Experience from "./Experience";

export default function App() {
  const [user, setUser] = useState(null);
  if (!user) return <Login onLogin={setUser} />;
  return <Experience user={user} onLogout={() => setUser(null)} />;
}
