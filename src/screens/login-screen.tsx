import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";
import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
//auth
import { useAuth } from "@/src/context/auth-context";
//
import { GOOGLE_CLIENT_ID, api } from "@/src/lib/api";
//google登录设置
GoogleSignin.configure({
  webClientId: GOOGLE_CLIENT_ID,
});

export function LoginScreen() {
  const { signIn } = useAuth();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  //img google
  const ICON_GOOGLE=require("../../assets/images/icons-google.webp");

  //登录注册提交
  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      setMessage("Completa correo y contrasena.");
      return;
    }

    setMessage("");
    const res = await api.post(isLoginMode ? "/login" : "/register", { email, password });
    await signIn({
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      user: res.data.user,
    });
  };

  //google登录
  const handleGooglePress = async () => {
    //返回结果
    const googleResponse = await GoogleSignin.signIn();
    //判断是否成功
    if(!isSuccessResponse(googleResponse)){
      return;
    }
    //获取idToken
    const idToken = googleResponse.data.idToken;
    //发送请求到后端
    const res = await api.post("/google/auth", { idToken });
    //userContext
    await signIn({
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      user: res.data.user,
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.keyboard}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
      >
        <View style={styles.card}>
          <View style={styles.decorPill} />
          <View style={styles.decorCorner} />

          <Text style={styles.eyebrow}>
            {isLoginMode ? "Zona privada" : "Nuevo equipo"}
          </Text>
          <Text style={styles.title}>
            {isLoginMode ? "Iniciar sesion" : "Registro"}
          </Text>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Correo electronico</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                placeholder="coco@gmail.es"
                placeholderTextColor="rgba(117, 105, 79, 0.7)"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contrasena</Text>
              <TextInput
                autoCapitalize="none"
                placeholder="********"
                placeholderTextColor="rgba(117, 105, 79, 0.7)"
                secureTextEntry
                style={styles.input}
                value={password}
                onChangeText={setPassword}
              />
            </View>

            {message ? <Text style={styles.message}>{message}</Text> : null}

            <Pressable style={styles.primaryButton} onPress={handleSubmit}>
              <Text style={styles.primaryButtonText}>
                {isLoginMode ? "Entrar" : "Crear cuenta"}
              </Text>
            </Pressable>

            <Pressable style={styles.googleButton} onPress={handleGooglePress}>
              <Image source={ICON_GOOGLE} style={styles.iconGoogle}/>
              <Text style={styles.googleButtonText}>Continuar con Google</Text>
            </Pressable>

            <Pressable
              style={styles.switchButton}
              onPress={() => setIsLoginMode((value) => !value)}
            >
              <Text style={styles.switchText}>
                {isLoginMode
                  ? "Aun no tienes cuenta? Registrate"
                  : "Ya tengo una cuenta, iniciar sesion"}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboard: {
    flex: 1,
    backgroundColor: "#ffc107",
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 16,
    paddingBottom: 36,
    backgroundColor: "#ffc107",
  },
  card: {
    position: "relative",
    gap: 18,
    overflow: "hidden",
    borderWidth: 4,
    borderColor: "#171717",
    borderRadius: 28,
    padding: 24,
    backgroundColor: "#ffffff",
    boxShadow: "8px 8px 0 #2463ff",
  },
  decorPill: {
    width: 76,
    height: 18,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    backgroundColor: "#ffd34f",
    boxShadow: "4px 4px 0 #171717",
  },
  decorCorner: {
    position: "absolute",
    right: -22,
    top: -18,
    width: 132,
    height: 72,
    borderWidth: 4,
    borderColor: "#ff4a18",
    borderTopLeftRadius: 0,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 22,
    backgroundColor: "#ffdbd1",
    transform: [{ rotate: "3deg" }],
  },
  eyebrow: {
    color: "#2463ff",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  title: {
    color: "#ff4a18",
    fontSize: 46,
    fontWeight: "900",
    lineHeight: 50,
  },
  form: {
    gap: 13,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    color: "#75694f",
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
  },
  input: {
    minHeight: 56,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 16,
    color: "#171717",
    fontSize: 16,
    fontWeight: "800",
    backgroundColor: "#fff8f6",
    boxShadow: "4px 4px 0 #171717",
  },
  message: {
    color: "#ff4a18",
    fontSize: 14,
    fontWeight: "900",
  },
  primaryButton: {
    minHeight: 62,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    marginTop: 8,
    backgroundColor: "#ff4a18",
    boxShadow: "0 7px 0 #2463ff",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "900",
  },
  googleButton: {
    minHeight: 62,
    flexDirection:"row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 12,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #171717",
  },
  iconGoogle:{
    width:25,
    height:25,
    margin:10,
  },
  googleButtonText: {
    color: "#171717",
    fontSize: 15,
    fontWeight: "900",
  },
  switchButton: {
    alignItems: "center",
    paddingTop: 6,
  },
  switchText: {
    color: "#2463ff",
    fontSize: 15,
    fontWeight: "900",
    textAlign: "center",
    textDecorationLine: "underline",
    textDecorationColor: "#ffd34f",
  },
});
