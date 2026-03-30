import { createSlice } from "@reduxjs/toolkit";
import { MODAL_STATE } from "../../common/states";

interface ConfigurationState {
  [MODAL_STATE.UPDATE_USER_MODAL]: boolean;
  [MODAL_STATE.CREATE_USER_MODAL]: boolean;
}

const initialState: ConfigurationState = {
  [MODAL_STATE.UPDATE_USER_MODAL]: false,
  [MODAL_STATE.CREATE_USER_MODAL]: false,
};

const slice = createSlice({
  name: "configuration",
  initialState,
  reducers: {
    toggleModal: (state, { payload: modalState }) => {
      switch (modalState) {
        case MODAL_STATE.UPDATE_USER_MODAL:
          state[MODAL_STATE.UPDATE_USER_MODAL] = !state[MODAL_STATE.UPDATE_USER_MODAL];
          break;
        case MODAL_STATE.CREATE_USER_MODAL:
          state[MODAL_STATE.CREATE_USER_MODAL] = !state[MODAL_STATE.CREATE_USER_MODAL];
          break;
        case MODAL_STATE.CLOSE:
          Object.keys(state).forEach((key) => {
            state[key as keyof ConfigurationState] = false;
          });
          break;
        default:
          break;
      }
    },
  },
});

export const { toggleModal } = slice.actions;
export const selectConfiguration = (state: { configuration: ConfigurationState }) => state.configuration;
export default slice.reducer;
