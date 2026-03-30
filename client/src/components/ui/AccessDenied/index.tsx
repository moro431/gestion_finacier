import { Link } from "react-router-dom";

const AccessDenied = () => (
  <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-100">
    <div className="bg-white shadow-lg rounded-xl p-8 text-center max-w-md">
      <h1 className="text-3xl font-bold text-red-600 mb-4">Accès refusé</h1>
      <p className="text-gray-600 mb-6">Vous n'avez pas les autorisations nécessaires pour accéder à cette page.</p>
      <Link to="/login" className="inline-flex items-center justify-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
        Retour à la connexion
      </Link>
    </div>
  </div>
);

export default AccessDenied;
