import { Form, Input, Button, message } from "antd";
import { useSignupMutation } from "../../redux/slices/authSlice";
import { useNavigate, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setUser } from "../../redux/slices/userSlice";
import type { AppDispatch } from "../../redux/store";

const UserIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M12 11c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M19 19c0-1.657-1.343-3-3-3H8c-1.657 0-3 1.343-3 3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MailIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M3 8.5v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M21 8.5l-9 6-9-6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LockIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="11" width="18" height="11" rx="2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PhoneIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface SignupResponse {
  token?: string;
  user?: {
    id: string;
    username: string;
    email: string;
    role: string;
  };
}

const Register = () => {
  const [form] = Form.useForm();
  const [signup, { isLoading }] = useSignupMutation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const onFinish = async (values: {
    username: string;
    email: string;
    password: string;
    telephone?: string;
  }) => {
    try {
      const payload = {
        ...values,
        role: "admin",
      };

      const data = (await signup(payload).unwrap()) as SignupResponse;
      message.success("Compte administrateur créé avec succès");

      if (data?.token && data?.user) {
        dispatch(setUser({ user: data.user, token: data.token }));
        form.resetFields();
        navigate("/");
        return;
      }

      navigate("/login");
    } catch (error: any) {
      console.error("Signup error:", error);
      message.error(
        error?.data?.message ||
          error?.data?.errors?.[0]?.msg ||
          "Échec de l'inscription. Vérifiez les informations saisies."
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 via-emerald-50/40 to-cyan-50">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8">
          <div className="w-full flex justify-center mb-6">
            <Link to="/">
              <img
                src="/logo-miner.png"
                alt="Logo finance"
                className="w-24 h-24 object-cover rounded-full cursor-pointer hover:opacity-90 transition"
              />
            </Link>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Créer un compte admin</h1>
            <p className="text-slate-500 text-sm">
              Accès réservé à l’espace de gestion financière.
            </p>
          </div>

          <Form
            layout="vertical"
            onFinish={onFinish}
            autoComplete="off"
            form={form}
            className="space-y-4"
          >
            <Form.Item
              label={<span className="text-sm font-medium text-neutral-700 flex items-center gap-2"><UserIcon className="w-4 h-4" /> Nom d'utilisateur</span>}
              name="username"
              rules={[{ required: true, message: "Veuillez entrer votre nom d'utilisateur" }]}
            >
              <Input
                placeholder="votre_username"
                autoComplete="username"
                className="h-11 rounded-xl border-slate-200 hover:border-emerald-500 focus:border-emerald-500"
              />
            </Form.Item>

            <Form.Item
              label={<span className="text-sm font-medium text-neutral-700 flex items-center gap-2"><MailIcon className="w-4 h-4" /> Email</span>}
              name="email"
              rules={[
                { required: true, message: "Veuillez entrer votre email" },
                { type: "email", message: "Veuillez entrer un email valide" },
              ]}
            >
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="votre.email@exemple.com"
                className="h-11 rounded-xl border-slate-200 hover:border-emerald-500 focus:border-emerald-500"
              />
            </Form.Item>

            <Form.Item
              label={<span className="text-sm font-medium text-neutral-700 flex items-center gap-2"><LockIcon className="w-4 h-4" /> Mot de passe</span>}
              name="password"
              rules={[
                { required: true, message: "Veuillez entrer votre mot de passe" },
                { min: 6, message: "Le mot de passe doit comporter au moins 6 caractères" },
              ]}
            >
              <Input.Password
                autoComplete="new-password"
                placeholder="••••••••"
                className="h-11 rounded-xl border-slate-200 hover:border-emerald-500 focus:border-emerald-500"
              />
            </Form.Item>

            <Form.Item
              label={<span className="text-sm font-medium text-neutral-700 flex items-center gap-2"><PhoneIcon className="w-4 h-4" /> Téléphone (optionnel)</span>}
              name="telephone"
              rules={[
                { pattern: /^\+?[0-9\s\-]{7,15}$/, message: "Veuillez entrer un numéro de téléphone valide" },
              ]}
            >
              <Input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Ex: +222 20 00 00 00"
                className="h-11 rounded-xl border-slate-200 hover:border-emerald-500 focus:border-emerald-500"
              />
            </Form.Item>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              Le compte créé sera enregistré avec le rôle <strong>Administrateur</strong>.
            </div>

            <Form.Item className="mt-6">
              <Button
                htmlType="submit"
                loading={isLoading}
                className="w-full h-12 bg-gradient-to-r from-emerald-500 to-cyan-600 hover:shadow-lg border-0 rounded-xl shadow-md transition-all duration-300 text-white font-medium text-base"
                type="primary"
              >
                Créer le compte
              </Button>
            </Form.Item>
          </Form>

          <div className="text-center mt-6 pt-6 border-t border-slate-100">
            <p className="text-sm text-neutral-600">
              Vous avez déjà un compte ?
              <Link to="/login" className="ml-1 text-emerald-600 hover:text-cyan-700 font-medium hover:underline">
                Se connecter
              </Link>
            </p>
          </div>
        </div>

        <div className="text-center mt-6">
          <p className="text-xs text-neutral-500">© 2026 Plateforme de gestion financière.</p>
        </div>
      </div>
    </div>
  );
};

export default Register;
