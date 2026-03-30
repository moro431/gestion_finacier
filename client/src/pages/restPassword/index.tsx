import { Form, Input, Button, message } from "antd";
import { Link } from "react-router-dom";
import { useResetPasswordMutation } from "../../redux/slices/authSlice";
import { useParams, useNavigate } from "react-router-dom";

const LockIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="11" width="18" height="11" rx="2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CheckIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
  </svg>
);

const ResetPassword = () => {
    const [form] = Form.useForm();
    const [resetPassword, { isLoading }] = useResetPasswordMutation();
    const { token } = useParams();
    const navigate = useNavigate();
  
    if (!token) {
      message.error("Le token de réinitialisation est manquant ou invalide.");
      navigate("/login");
      return null;
    }
  
    const onFinish = async (values: { password: string; confirmPassword: string }) => {
      if (values.password !== values.confirmPassword) {
        message.error("Les mots de passe ne correspondent pas !");
        return;
      }
  
      try {
        await resetPassword({ token, ...values }).unwrap();
        message.success("Votre mot de passe a été réinitialisé avec succès !");
        form.resetFields();
        setTimeout(() => navigate("/login"), 3000);
      } catch (error: unknown) {
        const errorMessage =
          (error as { data?: { message?: string } })?.data?.message ||
          "Une erreur est survenue. Veuillez réessayer.";
        message.error(errorMessage);
        console.error("Erreur lors de la réinitialisation :", error);
      }
    };
  
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8">
            
            {/* Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
                <LockIcon className="w-8 h-8 text-white" />
              </div>
            </div>

            {/* Title */}
            <h1 className="text-3xl font-bold text-center bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent mb-2">
              Créer un nouveau mot de passe
            </h1>
            
            <p className="text-neutral-600 text-center text-sm mb-6">
              Entrez votre nouveau mot de passe pour sécuriser votre compte.
            </p>

            {/* Form */}
            <Form 
              layout="vertical" 
              form={form} 
              onFinish={onFinish} 
              autoComplete="off"
              className="space-y-4"
            >
              <Form.Item
                label={<span className="text-sm font-medium text-neutral-700 flex items-center gap-2"><LockIcon className="w-4 h-4" /> Nouveau mot de passe</span>}
                name="password"
                rules={[
                  { required: true, message: "Veuillez entrer votre nouveau mot de passe !" },
                  { min: 6, message: "Le mot de passe doit contenir au moins 6 caractères !" },
                ]}
              >
                <Input.Password 
                  placeholder="••••••••" 
                  className="h-11 rounded-xl border-slate-200 hover:border-primary focus:border-primary"
                  prefix={<LockIcon className="w-4 h-4 text-neutral-400" />}
                  aria-label="Nouveau mot de passe" 
                />
              </Form.Item>
  
              <Form.Item
                label={<span className="text-sm font-medium text-neutral-700 flex items-center gap-2"><CheckIcon className="w-4 h-4" /> Confirmez le mot de passe</span>}
                name="confirmPassword"
                rules={[
                  { required: true, message: "Veuillez confirmer votre mot de passe !" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Les mots de passe ne correspondent pas !'));
                    },
                  }),
                ]}
              >
                <Input.Password 
                  placeholder="••••••••" 
                  className="h-11 rounded-xl border-slate-200 hover:border-primary focus:border-primary"
                  prefix={<CheckIcon className="w-4 h-4 text-neutral-400" />}
                  aria-label="Confirmez le mot de passe" 
                />
              </Form.Item>

              <Form.Item className="mt-6">
                <Button
                  type="primary"
                  htmlType="submit"
                  className="w-full h-12 bg-gradient-to-r from-primary to-secondary hover:shadow-lg border-0 rounded-xl shadow-md transition-all duration-300 text-white font-medium text-base"
                  loading={isLoading}
                >
                  {isLoading ? "Réinitialisation..." : "Réinitialiser le mot de passe"}
                </Button>
              </Form.Item>
            </Form>

            {/* Back to Login */}
            <div className="text-center mt-6 pt-6 border-t border-slate-100">
              <p className="text-sm text-neutral-600">
                Vous vous souvenez de votre mot de passe ? 
                <Link to="/login" className="ml-1 text-primary hover:text-secondary font-medium hover:underline">
                  Se connecter
                </Link>
              </p>
            </div>
          </div>

          <div className="text-center mt-6">
            <p className="text-xs text-neutral-500">© 2026 Plateforme Éducative. Tous droits réservés.</p>
          </div>
        </div>
      </div>
    );
  };
  
export default ResetPassword;