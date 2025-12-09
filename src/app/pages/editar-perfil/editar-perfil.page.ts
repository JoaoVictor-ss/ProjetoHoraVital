import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { onAuthStateChanged, User } from '@angular/fire/auth';
import { doc, setDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-editar-perfil',
  templateUrl: './editar-perfil.page.html',
  styleUrls: ['./editar-perfil.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class EditarPerfilPage implements OnInit {
  usuario : any = {
    nome: '',
    altura: null ,
    peso: null,
    idade: null,
    sexo: '',
    doencas: '',
    email: '',
    telefone: '',
  };

  private uid: string | null = null;

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit() {

    onAuthStateChanged(this.authService['auth'], async (user: User | null) => {
      if (user) {
        this.uid = user.uid;
        const data = await this.authService.getUserData(this.uid);
        if (data) {
          this.usuario = {...data };
        }
      }
    });
  }

  async SalvarPerfil() {
    if (!this.uid) {
      alert('Usuário não autenticado.');
      return;
    }
    
    try {
      await setDoc(
        doc(this.authService['firestore'], 'users', this.uid),
        { ...this.usuario},
        { merge: true }
      );

      alert('Perfil atualizado com sucesso!');
      this.router.navigate(['/tabs/tabs/perfil']);
    } catch (error: any) {
      console.error('Erro ao atualizar o perfil:' + error.message);
      alert('Erro ao atualizar o perfil: ' + error.message);
      }
    }
  }
