const usermodel=require("../models/UseModel")
const bcrypt =require("bcrypt")
const jwt =require("jsonwebtoken")
const accesskey=process.env.accesstoken
const refreshkey=process.env.refreshtoken
const nodemailer=require ("nodemailer")
const {join}=require("path")
const generateaccesstoken=(user)=>{
    return jwt.sign({id:user._id},accesskey,{expiresIn:"1h"})

}
const generaterefreshtoken=(user)=>{
    return jwt.sign({id:user._id},refreshkey,{expiresIn:"7h"})
}
let refreshtokens=[]
exports.createUser=async(req,res)=>{
    try{
        const user=new usermodel(req.body)
        await user.save()
        res.status(202).json({
            message:"user create avec succes",
            data:user
        }) 
    }
    catch(error){
        res.status(400).json({error:error.message})
    }
}
exports.getalluser=async(req,res)=>{
    try{
        const users=await usermodel.find()
        res.status(200).json({
            succes:true,
            message:"user found",
            data:users
        })

    }
    catch(error){
        res.status(400).json({
        succes:false,
        message:"failed to find user",
        data:null})

    }
}
// Récupérer un utilisateur par ID avec educations et experiences
exports.getUserById = async (req, res) => {
    try {
      const userId = req.params.id;
  
      const user = await usermodel
        .findById(userId)
        .populate("educations")
        .populate("experiences")
        .populate("certification")
        .populate("skill");
  
      if (!user) {
        return res.status(404).json({
          succes: false,
          message: "Utilisateur non trouvé",
          data: null,
        });
      }
  
      res.status(200).json({
        succes: true,
        message: "Utilisateur trouvé",
        data: user,
      });
    } catch (error) {
      res.status(400).json({
        succes: false,
        message: "Erreur lors de la récupération de l'utilisateur",
        data: null,
      });
    }
  };
  
exports.updateUser=async(req,res)=>{
    try{
        const userid=req.params.id
        const user=await usermodel.findByIdAndUpdate(userid,req.body,{new:true})
        res.status(200).json({
            succes:true,
            message:"user updated",
            data:user
        })
    }
    catch(error){
        res.status(400).json({succes:false,
        message:"failed to update user ",
        data:null})
    }
}
exports.deleteUser=async(req,res)=>{
    try{
        const userid=req.params.id
        const user=await usermodel.findByIdAndDelete(userid)
        res.status(200).json({
            succes:true,
            message:"user delete ",
            data:user})
    }
    catch(error){
        res.status(400).json({succes:false,
        message:"failed to delete user ",
        data:null })

    }
}
exports.login = async (req, res) => {
    try {
      const { email, password } = req.body;
      const userdata = await usermodel.findOne({ email: email.trim() });
  
      if (!userdata) {
        return res.status(400).json({ message: "Email n'existe pas" });
      }
  
      const matchingpassword = await bcrypt.compare(password.trim(), userdata.password);
      if (!matchingpassword) {
        return res.status(400).json({ message: "Mot de passe incorrect" });
      }
  
      const accesstoken = generateaccesstoken(userdata);
      const refreshtoken = generaterefreshtoken(userdata);
      refreshtokens.push(refreshtoken);
  
      res.status(200).json({
        success: true,
        message: "Connexion réussie",
        data: userdata,
        accesstoken,
        refreshtoken,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Erreur serveur",
        data: null,
      });
    }
  };
  
exports.forget=async(req,res)=>{
    try{
        const {email}=req.body  
        const userdata= await usermodel.findOne({email})
        if (!userdata){
            res.status(400).json({
                succes:false,
                message:"email incorrect"
            })

        }
        else{
            const generatetoken=jwt.sign({id:userdata._id},accesskey,{expiresIn:"5min"})
            await usermodel.findOneAndUpdate({email},{token:generatetoken},{new:true})
            const transporter = nodemailer.createTransport({
                service: "gmail",
                auth: {
                  user: 'farhatyasmine161@gmail.com',
                  pass: 'tzdf aymn xxwy gvmt',
                }
              });
              const mailOptions = {
                from : 'farhatyasmine161@email.com',
                 to : userdata.email,
                subject : "sending emails",
                html:`<b> clic here to take your token</b>,<a href=http://localhost:3000/reset/${generatetoken}>click</a>`
              };
              transporter.sendMail(mailOptions, function(error, info){
                if (error) {
                  console.log("Error!:" ,error);
                } else {
                  console.log('Email sent: ' + info.response);
                }
              });
              res.status(200).json({
                  succes:true,
                  message:"email envoyé avec succes"

              })
        }

      }
    catch(error){
        res.status(400).json({
            succes:false,
            message:"error lors de l envoie de l email",
            error:error.message
        })

    }
}
//fonction pour changer le mot de passe 
exports.resetPassword=async(req,res)=>{
    try{
        //jwt est pour faire l appel des operations de token
        const verifytoken=await jwt.verify(req.params.token,accesskey,async(error)=>{
            if(error){res.status(400).json({
                success:false,
                message:"failed to verify",
                data:null
            })
            }
            //pour cherche user correspondant dans les donnees (database)
            const user=await usermodel.findOne({token:req.params.token})
            const newpassword=await req.body.password
            user.password=newpassword
            user.token=undefined
            user.save()
            res.status(200).json({
                message:"your password is changed"
            })

        })
    }
    catch(error){
        res.status(400).json({message:"your password isnt changed"})
    }

}
// changer le mot de passe pour un utilisateur connecté
exports.changePassword = async (req, res) => {
  try {
    const userId = req.params.id; // ou bien req.user.id si tu utilises JWT auth middleware
    const { oldPassword, newPassword } = req.body;

    // Vérifier que l’utilisateur existe
    const user = await usermodel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Utilisateur non trouvé",
      });
    }

    // Vérifier l’ancien mot de passe
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Ancien mot de passe incorrect ❌",
      });
    }

    // Vérifier la force du nouveau mot de passe
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Le nouveau mot de passe doit contenir au moins 6 caractères",
      });
    }

    // Hasher le nouveau mot de passe
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    // Sauvegarder
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Mot de passe changé avec succès ✅",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Erreur serveur lors du changement du mot de passe",
      error: error.message,
    });
  }
};

exports.verify=async(req,res)=>{
    try{
        const userdata=await usermodel.findOne({code:req.params.code})
        if(!userdata){
            return res.sendFile(join(__dirname+"../../template/error.html"))
        }
        await usermodel.updateOne({_id:userdata._id},{
            $unset:{code:""},
            $set :{isverified:true}
        })
        return res.sendFile(join(__dirname+"../../template/success.html"))
    }
    catch(error){ 
        return res.sendFile(join(__dirname+"../../template/error.html"))

    }
}
