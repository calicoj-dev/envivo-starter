// Lo que devuelve la función `ver_preguntas`. Nunca dice qué celular la envió.
export type Pregunta = {
  id: string;
  texto: string;
  estado: "por_revisar" | "visible" | "respondida" | "oculta";
  apoyos: number;
  mia: boolean;
  ya_apoye: boolean;
};
