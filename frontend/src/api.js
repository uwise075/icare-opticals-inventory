
import axios from "axios";

const api = axios.create({
 baseURL: "https://icare-opticals-backend.onrender.com/api/",
});

api.interceptors.request.use((config) => {
  const savedAccount = localStorage.getItem("icare_account");

  if (savedAccount) {
    try {
      const account = JSON.parse(savedAccount);

      if (account.token) {
        config.headers.Authorization = `Token ${account.token}`;
      }
    } catch (error) {
      console.error("Account data error:", error);
    }
  }

  return config;
});

export const getProducts = () => api.get("products/");
export const addProduct = (product) => api.post("products/", product);
export const updateProduct = (id, product) =>
  api.patch(`products/${id}/`, product);
export const deleteProduct = (id) => api.delete(`products/${id}/`);

export default api;
