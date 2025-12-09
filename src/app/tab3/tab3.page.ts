import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
  AlertController,
  ToastController
} from '@ionic/angular/standalone';

import { collection, getDocs, deleteDoc, doc } from '@angular/fire/firestore';
import { AuthService } from '../services/auth';

import { onAuthStateChanged, User } from '@angular/fire/auth';

import { addIcons } from 'ionicons';
import { timeOutline, calendar, trashOutline } from 'ionicons/icons';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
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
    IonButton
  ],
})
export class Tab3Page implements OnInit {

  uid: string | null = null;
  historico: any[] = [];

  constructor(
    private authService: AuthService,
    private alertController: AlertController,
    private toastController: ToastController
  ) {
    addIcons({ timeOutline, calendar, trashOutline });
  }

  ngOnInit() {
    onAuthStateChanged(this.authService['auth'], (user: User | null) => {
      if (user) {
        this.uid = user.uid;
        this.carregarHistorico();
      }
    });
  }

  async ionViewWillEnter() {
    if(this.uid) {
      await this.carregarHistorico();
    }
  }

  async carregarHistorico() {
    if (!this.uid) return;

    try {
      const ref = collection(this.authService['firestore'], 'users', this.uid, 'historico');
      const snap = await getDocs(ref);

      this.historico = snap.docs.map(doc => {
        const data = doc.data();
        return {
          docId: doc.id,
          id: data['id'],
          ...data
        };
      });

      console.log(" Lendo do caminho:", `users/${this.uid}/historico`);
      console.log(' Histórico carregado:', this.historico);
    } catch (error) {
      console.error(' Erro ao carregar histórico:', error);
    }
  }

  async confirmarRemocao(docId: string) {
    const alert = await this.alertController.create({
      header: 'Remover',
      message: 'Deseja remover este item do histórico?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Excluir',
          role: 'confirm',
          handler: () => this.excluir(docId)
        }
      ]
    });

    await alert.present();
  }

  async excluir(docId: string) {
    if (!this.uid) {
      console.error(' UID não encontrado');
      return;
    }

    try {
      console.log(' Tentando excluir documento:', docId);
      console.log(' Caminho:', `users/${this.uid}/historico/${docId}`);

      const ref = doc(this.authService['firestore'], 'users', this.uid, 'historico', docId);
      await deleteDoc(ref);

      console.log(' Item removido com sucesso:', docId);
      
      await this.carregarHistorico();
      
      const toast = await this.toastController.create({
        message: 'Item removido do histórico',
        duration: 2000,
        position: 'bottom',
        color: 'success'
      });
      await toast.present();

    } catch (error) {
      console.error(' Erro ao excluir:', error);
      
      const alert = await this.alertController.create({
        header: 'Erro',
        message: 'Não foi possível remover o item. Tente novamente.',
        buttons: ['OK']
      });
      await alert.present();
    }
  }

  formatarData(data: string | any): string {
    if (!data) return'';

    if (data.toDate) {
      const d = data.toDate();
      return `$String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
    }

    if (typeof data === 'string' && data.includes('-')) {
      const [ano, mes, dia] = data.split('-');
      return `${dia}/${mes}/${ano}`;
    }
    return data;
  }
}