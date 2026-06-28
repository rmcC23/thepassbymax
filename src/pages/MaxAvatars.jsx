import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Redirects to the consolidated avatar selection page
export default function MaxAvatars() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/max-avatar-select", { replace: true });
  }, []);
  return null;
}