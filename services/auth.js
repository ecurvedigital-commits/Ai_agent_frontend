import api from "../api/axios";

export const registerUser = async (name, email, password) => {
  try {
    const payload = { name, email, password };
    const response = await api.post("/auth/signup", payload);
    if (response.token) {
      localStorage.setItem("token", response.token);
    }
    return response;
  } catch (error) {
    console.error("Signup Error:", error);
    throw error;
  }
};

export const loginUser = async (email, password) => {
  try {
    const payload = { email, password };
    const response = await api.post("/auth/login", payload);
    if (response.token) {
      localStorage.setItem("token", response.token);
    }
    return response;
  } catch (error) {
    console.error("Login Error:", error);
    throw error;
  }
};
