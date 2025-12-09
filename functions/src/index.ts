/**
 * Firebase Functions v2 – index.ts completo
 */

import {setGlobalOptions} from "firebase-functions/v2";
import {onSchedule} from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";

import * as admin from "firebase-admin";

admin.initializeApp();

setGlobalOptions({
  maxInstances: 10,
});

/**
 * Função CRON que roda a cada minuto
 * Verifica horários HH:MM e envia notificações push
 */
export const enviarLembretes = onSchedule(
  "* * * * *",
  async () => {
    const agora = new Date();
    const hhmm = agora.toTimeString().slice(0, 5);

    logger.info("Cron rodando — hora atual:", hhmm);

    const db = admin.firestore();
    const usersSnap = await db.collection("users").get();

    const allPromises: Promise<unknown>[] = [];

    for (const userDoc of usersSnap.docs) {
      const userData = userDoc.data();
      const tokens: string[] = userData?.fcmTokens || [];

      if (!tokens || tokens.length === 0) continue;

      const lembretesSnap = await userDoc.ref.collection("lembretes").get();

      for (const lembreteDoc of lembretesSnap.docs) {
        const lembrete = lembreteDoc.data();

        if (!Array.isArray(lembrete.medicamentos)) continue;

        for (const med of lembrete.medicamentos) {
          const horarios: string[] = Array.isArray(med.horarios) ?
            med.horarios :
            med.horario ?
              [med.horario] :
              [];

          for (const h of horarios) {
            if (!h) continue;

            const hhmmItem = h.length >= 5 ? h.slice(0, 5) : h;

            if (hhmmItem === hhmm) {
              logger.info(
                `Notificando usuário ${userDoc.id}:`+
                `Medicamento "${med.nome}" às ${hhmmItem}`
              );

              const notifPayload = {
                notification: {
                  title: "Hora do remédio",
                  body: `Está na hora de tomar: ${med.nome}`,
                },
                data: {
                  lembreteId: lembreteDoc.id,
                  userId: userDoc.id,
                },
              };

              const sendPromise = admin
                .messaging()
                .sendEachForMulticast({
                  tokens,
                  notification: notifPayload.notification,
                  data: notifPayload.data,
                })
                .then(async (response) => {
                  const tokensRemover: string[] = [];

                  response.responses.forEach((resp, idx) => {
                    if (!resp.success) {
                      const err = resp.error;
                      logger.warn("Erro em token:", tokens[idx], err);

                      if (
                        err?.code ===
                          "messaging/registration-token-not-registered" ||
                        err?.code === "messaging/invalid-registration-token"
                      ) {
                        tokensRemover.push(tokens[idx]);
                      }
                    }
                  });

                  if (tokensRemover.length > 0) {
                    logger.warn("Removendo tokens inválidos:", tokensRemover);

                    for (const t of tokensRemover) {
                      await userDoc.ref.update({
                        fcmTokens:
                          admin.firestore.FieldValue.arrayRemove(t),
                      });
                    }
                  }
                });

              allPromises.push(sendPromise);
            }
          }
        }
      }
    }

    await Promise.all(allPromises);
    logger.info("Execução finalizada.");

    return;
  }
);
