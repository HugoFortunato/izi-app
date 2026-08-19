export type SignInState = {
  success: boolean;
  message: string | null;
  error: string | null;
};

export type SignUpState = SignInState;

export const initialState: SignInState = {
  success: false,
  message: null,
  error: null,
};
