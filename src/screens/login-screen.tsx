//react native
import { useEffect, useMemo, useRef, useState } from "react";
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
//authentic
import { useAuth } from "@/src/context/auth-context";
import { GOOGLE_CLIENT_ID, api } from "@/src/lib/api";
import {GoogleSignin,isSuccessResponse,} from "@react-native-google-signin/google-signin";
//router
import { router } from "expo-router";
//font
import { fonts } from "@/src/theme/fonts";

const REQUEST_CODE_ENDPOINT = "/auth/email-code/request";
const VERIFY_CODE_ENDPOINT = "/auth/email-code/verify";
const CODE_LENGTH = 4;

GoogleSignin.configure({
  webClientId: GOOGLE_CLIENT_ID,
});

export function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "success">(
    "error",
  );
  const codeInputRef = useRef<TextInput>(null);

  const ICON_GOOGLE = require("../../assets/images/icons-google.webp");
  const normalizedEmail = useMemo(() => email.trim().toLowerCase(), [email]);
  const codeDigits = useMemo(
    () => Array.from({ length: CODE_LENGTH }, (_, index) => code[index] ?? ""),
    [code],
  );
  //reset estado
  const resetLoginForm = () => {
    setCode("");
    setCodeSent(false);
    setCountdown(0);
    setMessage("");
    setMessageTone("error");
  };
  useEffect(() => {
    if (countdown <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((value) => value - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const showMessage = (text: string, tone: "error" | "success" = "error") => {
    setMessage(text);
    setMessageTone(tone);
  };

  const handleRequestCode = async () => {
    if (!normalizedEmail) {
      showMessage("Escribe tu correo electronico.");
      return;
    }

    setSendingCode(true);
    setMessage("");

    try {
      await api.post(REQUEST_CODE_ENDPOINT, { email: normalizedEmail });
      setCodeSent(true);
      setCountdown(45);
      // showMessage("Te hemos enviado un codigo de acceso.", "success");
    } catch {
      showMessage("No hemos podido enviar el codigo. Intentalo otra vez.");
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    const cleanCode = code.trim();

    if (!normalizedEmail) {
      showMessage("Escribe tu correo electronico.");
      return;
    }

    if (cleanCode.length !== CODE_LENGTH) {
      showMessage("Introduce el codigo que has recibido.");
      return;
    }

    setVerifyingCode(true);
    setMessage("");

    try {
      const res = await api.post(VERIFY_CODE_ENDPOINT, {
        email: normalizedEmail,
        code: cleanCode,
      });
      //guardar user y token de email
      await signIn({
        accessToken: res.data.data.TB_ACCESS,
        refreshToken: res.data.data.TB_REFRESH,
        user: res.data.data.user,
      });
      //清空信息
      resetLoginForm();
      //router a perfil 
      router.replace("/account")

    } catch {
      showMessage("El codigo no es correcto o ha caducado.");
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleGooglePress = async () => {
    setGoogleLoading(true);
    setMessage("");

    try {
      const googleResponse = await GoogleSignin.signIn();

      if (!isSuccessResponse(googleResponse)) {
        return;
      }

      const idToken = googleResponse.data.idToken;
      const res = await api.post("/auth/google/verify", { idToken });
      //guardar user y token de google
      await signIn({
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
        user: res.data.user,
      });
      //清空信息
      resetLoginForm();
      //router a perfil
      router.replace("/account");
    } catch {
      showMessage("No hemos podido entrar con Google.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleChangeEmail = () => {
    setCode("");
    setCodeSent(false);
    setCountdown(0);
    setMessage("");
  };

  const handleCodeChange = (value: string) => {
    setCode(value.replace(/\D/g, "").slice(0, CODE_LENGTH));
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

          <Text style={styles.eyebrow}>Zona privada</Text>
          
            {codeSent? 
            (<Text style={styles.title}>Bienvenido</Text>):
            (<Text style={styles.title}>Iniciar sesion</Text>)
          }
            
            

          <View style={styles.form}>
            {!codeSent ? (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Correo electronico</Text>
                <TextInput
                  autoCapitalize="none"
                  autoComplete="email"
                  editable={!codeSent && !sendingCode && !verifyingCode}
                  keyboardType="email-address"
                  placeholder="coco@gmail.es"
                  placeholderTextColor="rgba(117, 105, 79, 0.7)"
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            ) : null}

            {codeSent ? (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Codigo de acceso</Text>
                <Pressable
                  accessibilityLabel="Codigo de acceso"
                  accessibilityRole="button"
                  style={styles.codeBoxes}
                  onPress={() => codeInputRef.current?.focus()}
                >
                  {codeDigits.map((digit, index) => (
                    <View
                      key={index}
                      style={[
                        styles.codeBox,
                        index === Math.min(code.length, CODE_LENGTH - 1) &&
                          styles.activeCodeBox,
                      ]}
                    >
                      <Text style={styles.codeBoxText}>{digit}</Text>
                    </View>
                  ))}

                  <TextInput
                    ref={codeInputRef}
                    autoCapitalize="none"
                    autoComplete="one-time-code"
                    caretHidden
                    keyboardType="number-pad"
                    maxLength={CODE_LENGTH}
                    style={styles.hiddenCodeInput}
                    textContentType="oneTimeCode"
                    value={code}
                    onChangeText={handleCodeChange}
                  />
                </Pressable>
              </View>
            ) : null}

            {message ? (
              <Text
                selectable
                style={[
                  styles.message,
                  messageTone === "success" && styles.successMessage,
                ]}
              >
                {message}
              </Text>
            ) : null}

            <Pressable
              disabled={sendingCode || verifyingCode}
              style={[
                styles.primaryButton,
                (sendingCode || verifyingCode) && styles.disabledButton,
              ]}
              onPress={codeSent ? handleVerifyCode : handleRequestCode}
            >
              <Text style={styles.primaryButtonText}>
                {codeSent
                  ? verifyingCode
                    ? "Comprobando..."
                    : "Entrar"
                  : sendingCode
                    ? "Enviando..."
                    : "Recibir codigo"}
              </Text>
            </Pressable>

            {codeSent ? (
              <View style={styles.codeActions}>
                <Pressable
                  disabled={countdown > 0 || sendingCode}
                  onPress={handleRequestCode}
                >
                  <Text
                    style={[
                      styles.codeActionText,
                      countdown > 0 && styles.mutedText,
                    ]}
                  >
                    {countdown > 0
                      ? `Reenviar en ${countdown}s`
                      : "Reenviar codigo"}
                  </Text>
                </Pressable>

                <Pressable onPress={handleChangeEmail}>
                  <Text style={styles.codeActionText}>Cambiar correo</Text>
                </Pressable>
              </View>
            ) : null}

            {codeSent? null:(<Pressable
              disabled={googleLoading}
              style={[
                styles.googleButton,
                googleLoading && styles.disabledButton,
              ]}
              onPress={handleGooglePress}
            >
              <Image source={ICON_GOOGLE} style={styles.iconGoogle} />
              <Text style={styles.googleButtonText}>
                {googleLoading ? "Conectando..." : "Continuar con Google"}
              </Text>
            </Pressable>)}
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
    fontFamily: fonts.bold,
    fontSize: 13,
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  title: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 46,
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
    fontFamily: fonts.bold,
    fontSize: 12,
    textTransform: "uppercase",
  },
  input: {
    minHeight: 56,
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    paddingHorizontal: 16,
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 16,
    backgroundColor: "#fff8f6",
    boxShadow: "4px 4px 0 #171717",
  },
  codeBoxes: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    maxWidth: 240,
    alignSelf: "center",
    gap: 15,
  },
  codeBox: {
    flex: 1,
    minWidth: 0,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 8,
    backgroundColor: "#fff8f6",
    boxShadow: "3px 3px 0 #171717",
  },
  activeCodeBox: {
    borderColor: "#ff4a18",
  },
  codeBoxText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 24,
    fontVariant: ["tabular-nums"],
  },
  hiddenCodeInput: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
  message: {
    color: "#ff4a18",
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  successMessage: {
    color: "#13512a",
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
    fontFamily: fonts.bold,
    fontSize: 22,
  },
  disabledButton: {
    opacity: 0.72,
  },
  codeActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
  codeActionText: {
    color: "#2463ff",
    fontFamily: fonts.bold,
    fontSize: 15,
    textDecorationLine: "underline",
    textDecorationColor: "#ffd34f",
  },
  mutedText: {
    color: "#75694f",
    textDecorationLine: "none",
  },
  googleButton: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#171717",
    borderRadius: 999,
    paddingHorizontal: 12,
    backgroundColor: "#ffffff",
    boxShadow: "4px 4px 0 #171717",
  },
  iconGoogle: {
    width: 25,
    height: 25,
    margin: 10,
  },
  googleButtonText: {
    color: "#171717",
    fontFamily: fonts.bold,
    fontSize: 15,
  },
});
