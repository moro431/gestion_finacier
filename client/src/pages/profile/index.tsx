import React, { useEffect } from "react";
import { Avatar, Card, Form, Input, Tag, message, Button } from "antd";
import { UserOutlined, MailOutlined, RobotOutlined, LogoutOutlined } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { useSignoutMutation } from "../../redux/slices/authSlice";
import { clearUser, selectCurrentUser, setUser } from "../../redux/slices/userSlice";
import ButtonComponent from "../../components/ui/ButtonComponent";
import { useGetUserDetailsQuery, useUpdateUserMutation } from "../../redux/slices/usersSlice";
import { getRoleLabel } from "../../utils/roles";

const Profile: React.FC = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [signout, { isLoading: signoutLoading }] = useSignoutMutation();
  const [form] = Form.useForm();
  const [updateUserAPI, { isLoading: updateLoading }] = useUpdateUserMutation();

  const { id } = useParams<{ id: string }>();
  const { data: userData, refetch } = useGetUserDetailsQuery(id);
  
  const user = useSelector(selectCurrentUser);
  
  useEffect(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    if (userData) {
      form.setFieldsValue({
        username: userData.username || "",
        email: userData.email || "",
        password: "",
        confirmPassword: "",
      });
    }
  }, [form, userData]);
  
  const handleUpdateUser = async (values: { username: string; email: string; password: string; confirmPassword: string }) => {
    try {
      if (!id) {
        message.error("Utilisateur introuvable");
        return;
      }

      // Vérification des mots de passe
      if (values.password && values.password !== values.confirmPassword) {
        message.error("Les mots de passe ne correspondent pas !");
        return;
      }

      const payload: { id: string; username: string; email: string; password?: string } = {
        id,
        username: values.username,
        email: values.email,
      };

      if (values.password) {
        payload.password = values.password;
      }

      // Mise à jour via l'API
      const { user: updatedUser, token } = await updateUserAPI(payload).unwrap();
      message.success("Utilisateur mis à jour avec succès !");

      // Mise à jour dans Redux avec le nouveau token
      dispatch(setUser({ user: updatedUser, token }));

      form.setFieldsValue({ password: "", confirmPassword: "" });
      refetch(); // Récupère à nouveau les informations utilisateur du backend si nécessaire
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      message.error(error?.data?.message || "Erreur lors de la mise à jour de l'utilisateur");
    }
  };

  const handleSignout = async () => {
    try {
      await signout(null);
      dispatch(clearUser());
      navigate("/login");
      message.info("Utilisateur déconnecté");
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className="flex flex-col items-center p-6 min-h-screen">
      <Card className="w-full max-w-2xl shadow-lg rounded-lg mt-10">
        <div className="flex justify-between mb-6">
          <h1 className="text-lg">Détails de l'utilisateur :</h1>
          <ButtonComponent
            icon={<LogoutOutlined />}
            name="Se déconnecter"
            onClick={handleSignout}
            bgColor="bg-red-500"
            loading={signoutLoading}
          />
        </div>

        <div className="flex flex-col items-center">
          <Avatar size={100} icon={<UserOutlined />} />
          <h1 className="text-2xl font-semibold mt-4">{userData?.username}</h1>
          <p className="text-gray-600 mb-1">
            <MailOutlined /> {userData?.email}
          </p>
          <Tag color="magenta">
            <RobotOutlined /> {getRoleLabel(userData?.role)}
          </Tag>
        </div>

        <Form
          layout="vertical"
          className="mt-8"
          initialValues={{
            username: user?.username, // Correction ici
            email: user?.email, // Correction ici
          }}
          onFinish={handleUpdateUser}
          form={form}
        >
          <Form.Item
            label="Nom d'utilisateur"
            name="username"
            rules={[{ required: true, message: "Veuillez entrer votre nom d'utilisateur !" }]}
          >
            <Input placeholder="Entrez votre nom d'utilisateur" autoComplete="username" />
          </Form.Item>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: "Veuillez entrer votre email !" },
              { type: "email", message: "Veuillez saisir un email valide !" },
            ]}
          >
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Entrez votre email"
            />
          </Form.Item>

          {/* Champ de mot de passe */}
          <Form.Item
            label="Mot de passe"
            name="password"
            rules={[{ min: 6, message: "Le mot de passe doit comporter au moins 6 caractères" }]}
          >
            <Input.Password
              autoComplete="new-password"
              placeholder="Entrez un nouveau mot de passe"
            />
          </Form.Item>

          {/* Confirmation du mot de passe */}
          <Form.Item
            label="Confirmer le mot de passe"
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const password = getFieldValue('password');

                  if (!password && !value) {
                    return Promise.resolve();
                  }

                  if (password && !value) {
                    return Promise.reject(new Error("Veuillez confirmer votre mot de passe !"));
                  }

                  if (!value || password === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Les deux mots de passe ne correspondent pas !'));
                },
              }),
            ]}
          >
            <Input.Password
              autoComplete="new-password"
              placeholder="Confirmer le nouveau mot de passe"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={updateLoading}
              disabled={updateLoading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded"
            >
              Enregistrer
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default Profile;
