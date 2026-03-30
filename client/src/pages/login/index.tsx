import { Form, Input, Button, message, Checkbox } from "antd";
import { useSigninMutation } from "../../redux/slices/authSlice";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setUser } from "../../redux/slices/userSlice";
import type { AppDispatch } from "../../redux/store";

interface CurrentUser {
  id: string;
  username: string; 
  email: string;
  role: string;
}
// Inline SVG icons to avoid adding an external dependency (replaces lucide-react)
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

const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const EyeOffIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7 .98-1.74 2.4-3.3 4.17-4.59" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22.54 11.12S18 4 12 4c-1.71 0-3.33.32-4.78.87" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M1 1l22 22" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LogInIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10 17L15 12 10 7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15 12H3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface LoginResponse {
  user: CurrentUser;
  token: string;
}

const Login = () => {
  const [form] = Form.useForm();
  const [signin, { isLoading }] = useSigninMutation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Couleurs premium du dashboard
  const QB_BLUE = "#2563eb";
  const QB_TEXT = "#0f172a";
  const QB_MUTED = "#64748b";

  const onFinish = async (values: { email: string; password: string; remember?: boolean }) => {
    try {
      const response = (await signin(values).unwrap()) as LoginResponse;

      dispatch(setUser({ user: response.user, token: response.token }));
      message.success("Connexion réussie !");
      form.resetFields();
      navigate("/");
    } catch (err) {
      const error = err as { data?: { message?: string } };
      const errorMessage = error?.data?.message || "Identifiants invalides, veuillez réessayer";
      message.error(errorMessage);
      console.error("Erreur de connexion :", error);
    }
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-6" 
      style={{ 
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.65), rgba(15, 23, 42, 0.65)), url(/logo-miner.png)`, 
        backgroundSize: 'cover', 
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}
    >
      <div className="relative w-full max-w-md">
        {/* Centered Form Card with Premium Dashboard Style */}
        <div 
          className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-8 w-full transition-all duration-300 backdrop-blur-sm"
          style={{
            borderRadius: 24,
            border: "1px solid #e6ecf2",
            boxShadow: "0 14px 36px rgba(15, 23, 42, 0.08)"
          }}
        >
            <div className="flex items-center justify-center mb-8">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full blur-xl opacity-20"></div>
                <img src="/logo-miner.png" alt="Logo de l'organisation" className="relative h-20 w-20 object-cover rounded-full shadow-lg" />
              </div>
            </div>

            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold" style={{ color: QB_TEXT }}>Connexion</h1>
              <p className="mt-2" style={{ color: QB_MUTED, fontSize: "14px" }}>Entrez vos identifiants pour accéder à votre compte</p>
            </div>

            <Form
              layout="vertical"
              form={form}
              initialValues={{ remember: true }}
              onFinish={onFinish}
              autoComplete="off"
              className="space-y-5"
            >
              <Form.Item
                label={<span className="font-medium" style={{ color: QB_TEXT, fontSize: "13px" }}>Adresse email</span>}
                name="email"
                rules={[{ required: true, message: "Veuillez entrer votre email !" }, { type: "email", message: "Entrez un email valide !" }]}
              >
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="votre.email@exemple.com"
                  className="h-12 rounded-lg border-slate-300"
                  style={{ 
                    borderRadius: "12px",
                    fontSize: "14px",
                    backgroundColor: "#f8f9fa"
                  }}
                  prefix={<MailIcon className="w-4 h-4" style={{ color: QB_MUTED }} />}
                  aria-label="Email"
                />
              </Form.Item>

              <Form.Item
                label={<span className="font-medium" style={{ color: QB_TEXT, fontSize: "13px" }}>Mot de passe</span>}
                name="password"
                rules={[{ required: true, message: "Veuillez entrer votre mot de passe !" }, { min: 6, message: "Le mot de passe doit comporter au moins 6 caractères" }]}
              >
                <Input.Password
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-12 rounded-lg"
                  style={{ 
                    borderRadius: "12px",
                    fontSize: "14px",
                    backgroundColor: "#f8f9fa"
                  }}
                  iconRender={(visible) => (visible ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />)}
                  prefix={<LockIcon className="w-4 h-4" style={{ color: QB_MUTED }} />}
                  aria-label="Mot de passe"
                />
              </Form.Item>

              <div className="flex items-center justify-between pt-2">
                <Form.Item name="remember" valuePropName="checked" noStyle>
                  <Checkbox style={{ color: QB_TEXT, fontSize: "13px" }}>Se souvenir de moi</Checkbox>
                </Form.Item>

                <Link to="/forgot-password" className="font-medium hover:underline" style={{ color: QB_BLUE, fontSize: "13px" }}>
                  Mot de passe oublié ?
                </Link>
              </div>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  className="w-full h-12 border-0 rounded-lg shadow-md transition-all duration-300 text-white font-medium flex items-center justify-center gap-2 text-base"
                  style={{ 
                    background: `linear-gradient(135deg, ${QB_BLUE} 0%, #1d4ed8 100%)`,
                    borderRadius: "12px"
                  }}
                  loading={isLoading}
                  icon={<LogInIcon className="w-4 h-4" />}
                >
                  {isLoading ? "Connexion en cours..." : "Se connecter"}
                </Button>
              </Form.Item>
            </Form>

          
            <div className="mt-6 pt-6" style={{ borderTop: "1px solid #e6ecf2" }}>
              <p className="text-center" style={{ color: QB_MUTED, fontSize: "13px" }}>
                Vous n'avez pas de compte ? 
                <Link to="/register" className="ml-2 font-medium" style={{ color: QB_BLUE }}>
                  Créer un compte
                </Link>
              </p>
            </div>
        </div>

        <div className="text-center mt-8">
          <p style={{ color: QB_MUTED, fontSize: "12px" }}>© 2026 Plateforme de gestion financière. Tous droits réservés. | <Link to="#" style={{ color: QB_MUTED }}>Politique de confidentialité</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Login;
