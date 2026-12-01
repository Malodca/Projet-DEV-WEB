import { Link, useLocation, useNavigate } from "react-router-dom";
import FormBuilder from "../components/FormBuilder";
import { useAuth } from "../context/AuthContext";

const fields = [
  { name: "login", label: "Nom d'utilisateur ou email", required: true },
  { name: "password", label: "Mot de passe", type: "password", required: true },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(values) {
    await login(values);
    navigate(location.state?.from || "/events");
  }

  return (
    <div className="card auth-card">
      <h1>Connexion</h1>
      <FormBuilder fields={fields} onSubmit={handleSubmit} submitLabel="Se connecter" />
      <p>
        Pas encore de compte ? <Link to="/register">Créer un compte</Link>
      </p>
    </div>
  );
}
