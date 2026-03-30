import { Form, Input, Button, message } from "antd";
import { Link } from "react-router-dom";
import { useForgotPasswordMutation } from "../../redux/slices/authSlice";

const MailIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M3 8.5v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M21 8.5l-9 6-9-6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LockIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" {...props} xmlns="http://www.w3.org/2000/svg">
    <path d="M21 15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ForgotPassword = () => {
  const [form] = Form.useForm();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const onFinish = async (values: { email: string }) => {
    try {
      await forgotPassword(values).unwrap();
      message.success("Un email de réinitialisation a été envoyé si l'adresse existe dans notre base.");
      form.resetFields();
    } catch (error: unknown) {
      const errorMessage =
        error && typeof error === "object" && "data" in error && error.data && typeof error.data === "object" && "message" in error.data
          ? (error.data as { message?: string }).message || "Une erreur est survenue. Veuillez réessayer."
          : "Une erreur est survenue. Veuillez réessayer.";
      message.error(errorMessage);
      console.error("Erreur lors de la demande de réinitialisation :", error);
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
            Réinitialiser le mot de passe
          </h1>
          
          <p className="text-neutral-600 text-center text-sm mb-6">
            Entrez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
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
              label={<span className="text-sm font-medium text-neutral-700 flex items-center gap-2"><MailIcon className="w-4 h-4" /> Adresse email</span>}
              name="email"
              rules={[
                { required: true, message: "Veuillez entrer votre email !" },
                { type: "email", message: "Entrez un email valide !" }
              ]}
            >
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="votre.email@exemple.com"
                className="h-11 rounded-xl border-slate-200 hover:border-primary focus:border-primary"
                prefix={<MailIcon className="w-4 h-4 text-neutral-400" />}
                aria-label="Email"
              />
            </Form.Item>

            <Form.Item className="mt-6">
              <Button
                type="primary"
                htmlType="submit"
                className="w-full h-12 bg-gradient-to-r from-primary to-secondary hover:shadow-lg border-0 rounded-xl shadow-md transition-all duration-300 text-white font-medium text-base"
                loading={isLoading}
              >
                {isLoading ? "Envoi en cours..." : "Envoyer un lien de réinitialisation"}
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

export default ForgotPassword;
