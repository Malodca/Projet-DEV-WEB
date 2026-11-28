import { Link, useNavigate } from "react-router-dom";
import FormBuilder from "../components/FormBuilder";
import { useAuth } from "../context/AuthContext";

const fields = [
  { name: "username", label: "Nom d'utilisateur", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  {
    name: "password",
    label: "Mot de passe (8 caractères minimum)",
    type: "password",
    required: true,
  },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(values) {
    await register(values);
    navigate("/events");
  }

  return (
    <div>
      <h1>Créer un compte</h1>
      <FormBuilder fields={fields} onSubmit={handleSubmit} />
      <p>
        Déjà inscrit ? <Link to="/login">Se connecter</Link>
      </p>
    </div>
  );
}