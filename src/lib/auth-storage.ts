import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

//token 安全地存到手机里、取出来、删除掉。
export const authStorage = {
    //存储token
    setTokens:async(accessToken:string,refreshToken:string)=>{
        //存储业务token
        await SecureStore.setItemAsync(ACCESS_TOKEN_KEY,accessToken);
        //存储更新Token
        if(refreshToken){
            await SecureStore.setItemAsync(REFRESH_TOKEN_KEY,refreshToken);
        }
    },

//获取token
getTokens:()=>SecureStore.getItemAsync(ACCESS_TOKEN_KEY),

//去除token
clearTokens: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};
