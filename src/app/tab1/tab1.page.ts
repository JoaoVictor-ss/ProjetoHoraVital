import { Component, OnInit, OnDestroy } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonLabel,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonList,
  IonThumbnail,
  IonIcon,
  IonButton,
  AlertController
} from '@ionic/angular/standalone';

import { ExploreContainerComponent } from '../explore-container/explore-container.component';

import { addIcons } from 'ionicons';
import {
  timeOutline,
  calendar,
  notifications,
  notificationsOff,
  createOutline,
  alarmOutline
} from 'ionicons/icons';

import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../services/auth';
import { onAuthStateChanged, User } from '@angular/fire/auth';
import { collection, getDocs,doc,setDoc,deleteDoc,Timestamp } from '@angular/fire/firestore';
import { CommonModule } from '@angular/common';
import { LocalNotifications } from '@capacitor/local-notifications';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonLabel,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonList,
    IonThumbnail,
    IonIcon,
    IonButton,
    RouterLink,
    ExploreContainerComponent,
    CommonModule
  ],
})
export class Tab1Page implements OnInit, OnDestroy  {

  uid: string | null = null;
  lembretes: any[] = [];

  alarms: any = {};
  horarios: any = {};
  alarmeTocando: boolean = false;
  audio = new Audio('assets/sounds/alarm.mp3');

  private intervalHandle: any;

  constructor(
    private authService: AuthService,
    private alertController: AlertController,
    private router: Router
  ) {
    addIcons({
      timeOutline,
      calendar,
      notifications,
      notificationsOff,
      createOutline,
      alarmOutline,
    });

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        if(event.urlAfterRedirects.includes('/tabs/tab1')) {
          this.buscarLembretes();
        }
      }
    })

    this.verificarAlarme();
  }

  ngOnInit() {
    onAuthStateChanged(this.authService['auth'], (user: User | null) => {
      if (user) {
        this.uid = user.uid;
        this.buscarLembretes();
      }
    });

    this.intervalHandle = setInterval(() => this.verificarAlarme(), 1000);
  }

  ionViewWillEnter() {
    this.buscarLembretes();
  }

  ngOnDestroy() {
    if(this.intervalHandle) {
      clearInterval(this.intervalHandle);
    }
  }

  async buscarLembretes() {
    if (!this.uid) return;

    try {
      const ref = collection(this.authService['firestore'], 'users', this.uid, 'lembretes');
      const snap = await getDocs(ref);

      this.lembretes = snap.docs.map(d => ({ id: d.id, ...(d.data() as any)}));

      console.log('Lembretes Carregados:', this.lembretes);

      this.lembretes.forEach(l => {
        this.alarms[l.id] = this.alarms[l.id] ?? false;

        const horariosArray: string[] = [];
        if(Array.isArray(l.medicamentos)) {
          l.medicamentos.forEach((m: any) => {
            if (Array.isArray(m.horarios)) {
              horariosArray.push(...m.horarios.filter(Boolean));
            } else if (m.horario) {
              horariosArray.push(m.horario);
            }
          });
        }

        this.horarios[l.id] = horariosArray.join(' • ');
        });

      } catch (err) {
        console.error('Erro ao buscar Lembretes:', err);
      }
    }

    getHorarios(lembrete: any): string {
      const horarios: string[] = [];

      if (Array.isArray(lembrete.medicamentos)) {
        for(const med of lembrete.medicamentos) {

          if (Array.isArray(med.horarios)) {
            for(const h of med.horarios) {
              if (h) horarios.push(h);
            }
          } else if (med.horario) {
            horarios.push(med.horario);
          }
        }
      }
      return horarios.join(' • ');
    }

    editar(lembrete: any) {
      this.router.navigate(['/editar-lembrete', this.uid, lembrete.id]);
    }

    async finalizar(lembrete: any) {
      const confirm = await this.alertController.create({
        header: 'Finalizar Lembrete',
        message: 'Deseja realmente finalizar este Lembrete?',
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Finalizar',
            handler: () => {
              this.pedirObservacao(lembrete);
            },
          },
        ],
      });
      await confirm.present();
    }

private async pedirObservacao(lembrete: any) {
    const alert = await this.alertController.create({
      header: 'Observação (opcional)',
      inputs: [
        {
          name: 'obs',
          type: 'textarea',
          placeholder: 'Digite uma observação...'
        }
      ],
      buttons: [
        {text: 'Cancelar', role: 'cancel' },
        {
          text: 'OK',
          handler: async (data) => {
            const observacao = data.obs ?? '';
            await this.moverParaHistorico(lembrete, observacao);
          }
        }
      ]
    });

    await alert.present();
  }

  private async moverParaHistorico(lembrete: any, observacao: string) {
    if (!this.uid) return;

    try {
      const historicoRef = doc(collection(this.authService['firestore'], 'users', this.uid, 'historico'));
      await setDoc(historicoRef, {
        ...lembrete,
        observacao,
        finalizadoEm: Timestamp.now()
      });

      const lembreteRef = doc(this.authService['firestore'], 'users', this.uid, 'lembretes', lembrete.id);
      await deleteDoc(lembreteRef);

      await this.buscarLembretes();

    } catch (err) {

    }
  }

  habilitarAudio() {
    this.audio.play()
    .then(() => {
      this.audio.pause();
      this.audio.currentTime = 0;
      console.log('Áudio habilitado.');
    })
    .catch((err) => console.log('Erro ao liberar áudio:', err));
  }

  toggleAlarm(lembreteId: string) {
    this.alarms[lembreteId] = !this.alarms[lembreteId];

    if (this.alarms[lembreteId]) {
      this.audio.currentTime = 0;
      this.audio.play();
      this.alarmeTocando = true;

      setTimeout(() => {
        this.desligarAlarme();
      }, 2000);
      } else {
        this.desligarAlarme();
      }
    }

    desligarAlarme() {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.alarmeTocando = false;
    }

    verificarAlarme() {
      const Agora = new Date();
      const horaAtual = Agora.toTimeString().slice(0, 5);
      for (const lembrete of this.lembretes) {
        const ligado = this.alarms[lembrete.id];
        if (!ligado) continue;

        let encontrou = false;
        if (Array.isArray(lembrete.medicamentos)) {
          for (const med of lembrete.medicamentos) {
            if (Array.isArray(med.horarios)) {
              for (const h of med.horarios) {
                if (!h) continue;

                const hhmm = h.length >= 5 ? h.slice(0,5) : h;
                if (hhmm === horaAtual) {
                  encontrou = true;
                  break;
                }
              }
            }
            if (encontrou) break;
            }
          }
          if (encontrou && !this.alarmeTocando) {
            this.audio.currentTime = 0;
            this.audio.play();
            this.alarmeTocando = true;
            console.log('Alarme tocando para lembrete ', lembrete.id);
          }
        }
      }

      async agendarNotificacoes() {
        if (!this.lembretes || this.lembretes.length === 0) return;

        const perm = await LocalNotifications.requestPermissions();
        if (perm.display !== 'granted') {
          console.warn('Permissão de notificações negada');
          return;
        }

        const pending = await LocalNotifications.getPending();
    if (pending && pending.notifications?.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n: any) => ({ id: n.id }))
      });
    }

    const horariosMap: { [hora: string]: string[] } = {};

    this.lembretes.forEach(l => {
      if (!Array.isArray(l.medicamentos)) return;
      l.medicamentos.forEach((med: any) => {
        if (!Array.isArray(med.horarios)) return;
        med.horarios.forEach((h: string) => {
          if (!h) return;
          horariosMap[h] = horariosMap[h] || [];
          horariosMap[h].push(med.nome);
        });
      });
    });

    let id = 1;
    for (const hora in horariosMap) {
      const medList = horariosMap[hora];
      const mensagem = `Está na hora de tomar: ${medList.join(', ')}`;

      const [hh, mm] = hora.split(':').map(Number);
      const agora = new Date();
      const notifyTime = new Date();
      notifyTime.setHours(hh, mm, 0, 0);
      if (notifyTime < agora) notifyTime.setDate(notifyTime.getDate() + 1);

      await LocalNotifications.schedule({
        notifications: [
          {
            id: id++,
            title: 'Lembrete do medicamento',
            body: mensagem,
            schedule: { at: notifyTime },
            sound: 'default',
            smallIcon: '/assets/icon/horavital.png'
          }
        ]
      });
    }
  }
}