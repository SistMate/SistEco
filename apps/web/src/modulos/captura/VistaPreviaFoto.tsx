import styles from "./captura.module.css";

type Props = {
  /** data URL de la foto ya comprimida, o null si aún no hay foto */
  imagen: string | null;
};

export function VistaPreviaFoto({ imagen }: Props) {
  return (
    <div className={styles.visor}>
      <span className={styles.avisoVisor}>Encuadra todo el enunciado</span>
      <span className={`${styles.esquina} ${styles.arribaIzq}`} />
      <span className={`${styles.esquina} ${styles.arribaDer}`} />
      <span className={`${styles.esquina} ${styles.abajoIzq}`} />
      <span className={`${styles.esquina} ${styles.abajoDer}`} />
      {imagen && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imagen} alt="Vista previa del enunciado" className={styles.fotoPrevia} />
      )}
    </div>
  );
}
