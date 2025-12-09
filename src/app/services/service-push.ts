import { Injectable } from '@angular/core';
import { PushNotifications, Token, PushNotificationSchema, PermissionStatus, ActionPerformed } from '@capacitor/push-notifications';
import { AuthService } from './auth';
import { onAuthStateChanged, User } from '@angular/fire/auth';

@Injectable({
  providedIn: 'root'
})
export class PushService {
  private currentToken: string | null = null;

  constructor(private authService: AuthService) {}

  
  async initPush() {
    try {
      const permission: PermissionStatus = await PushNotifications.requestPermissions();
      if (permission.receive !== 'granted') {
        console.warn('Permissão de push não concedida.', permission);
        return;
      }

      await PushNotifications.register();

      PushNotifications.addListener('registration', async (token: Token) => {
        console.log('FCM token:', token.value);
        this.currentToken = token.value;
        const user = this.authService.getCurrentUser();
        if (user && user.uid) {
          try {
            await this.authService.addFcmToken(user.uid, token.value);
            console.log('Token salvo no Firestore');
          } catch (err) {
            console.error('Erro salvando token no Firestore:', err);
          }
        }
      });

      PushNotifications.addListener('registrationError', (err) => {
        console.error('Erro ao registrar push:', err);
      });

      PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
        console.log('pushNotificationReceived:', notification);
      });

      PushNotifications.addListener('pushNotificationActionPerformed', (action: ActionPerformed) => {
        console.log('pushNotificationActionPerformed', action);
      });

    } catch (err) {
      console.error('Erro initPush:', err);
    }
  }

  async unregisterToken() {
    if (!this.currentToken) return;
    const user = this.authService.getCurrentUser();
    if (user && user.uid) {
      try {
        await this.authService.removeFcmToken(user.uid, this.currentToken);
      } catch (err) {
        console.error('Erro removendo token:', err);
      }
    }
    this.currentToken = null;
  }
}
