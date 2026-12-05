using System.Windows;
using OracleDns.ViewModels;

namespace OracleDns.Views;

public partial class ProfileEditorDialog : Window
{
    public ProfileEditorDialog(ProfileEditorViewModel viewModel)
    {
        InitializeComponent();
        DataContext = viewModel;
        viewModel.RequestClose += (_, accepted) =>
        {
            DialogResult = accepted;
            Close();
        };
    }
}
